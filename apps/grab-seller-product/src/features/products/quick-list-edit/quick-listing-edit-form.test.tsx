import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { UseContextBarOptions } from "@khinemyaezin/seller-ui";
import type { QuickListingDetailResponse } from "@/features/products/types";
import { QuickListingEditForm } from "./quick-listing-edit-form";

const mockSubmit = vi.fn();
const mockUseContextBar = vi.fn<(options: UseContextBarOptions) => void>();

vi.mock("./use-quick-listing-update-submit", () => ({
  useQuickListingUpdateSubmit: () => ({ submit: mockSubmit }),
}));

vi.mock("@/features/products/ui/quick-listing-details-fieldset", async () => {
  const { useFormContext } = await import("react-hook-form");
  return {
    QuickListingDetailsFieldSet: ({ disabled }: { disabled?: boolean }) => {
      const { register } = useFormContext();
      return (
        <input
          aria-label="Title"
          disabled={disabled}
          {...register("title", { required: "Title is required." })}
        />
      );
    },
  };
});

vi.mock("@/features/products/ui/quick-listing-media-fieldset", () => ({
  QuickListingMediaFieldSet: () => <div>media</div>,
}));

vi.mock("@/features/products/ui/quick-listing-pricing-fieldset", () => ({
  QuickListingPricingFieldSet: () => <div>pricing</div>,
}));

vi.mock("@/features/products/ui/quick-listing-optional-fieldset", () => ({
  QuickListingOptionalFieldSet: () => <div>optional</div>,
}));

vi.mock("@khinemyaezin/seller-ui", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@khinemyaezin/seller-ui")>();
  return {
    ...actual,
    useContextBar: (options: UseContextBarOptions) => mockUseContextBar(options),
  };
});

const baseDetail: QuickListingDetailResponse = {
  quickListingSupported: true,
  productId: "prod-1",
  productVersion: 2,
  variantId: "var-1",
  variantVersion: 1,
  sku: "SKU-1",
  title: "Headphones",
  categoryId: "cat-1",
  categoryName: "Audio",
  condition: "NEW",
  currencyCode: "MMK",
  currencyScale: 0,
  quantity: 3,
  inventoryItemId: "inv-1",
  homeDispatchLocationId: "loc-home",
  websiteSalesChannelId: "sc-web",
  status: "DRAFT",
  slug: "headphones",
  publicStorePath: "/store/alice",
  medias: [],
};

describe("QuickListingEditForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSubmit.mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
  });

  it("registers useContextBar without inline submit buttons and seeds status", () => {
    render(
      <QuickListingEditForm
        detail={baseDetail}
        updateLink={{ href: "/workflows/update-sellable-product" }}
        canUpdate
        outcome={null}
      />,
    );

    expect(screen.queryByRole("button", { name: /Save Draft/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /Save Changes/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /Publish to My Store now/i })).toBeNull();
    expect(screen.getByLabelText("Status")).toHaveTextContent("Draft");

    const latest = mockUseContextBar.mock.calls.at(-1)?.[0];
    expect(latest).toMatchObject({
      dirty: false,
      groupId: "quick-listing-edit",
      label: "Edit Listing",
    });
  });

  it("tracks dirty changes, calls submit on ContextBar save, and restores detail on discard", async () => {
    render(
      <QuickListingEditForm
        detail={baseDetail}
        updateLink={{ href: "/workflows/update-sellable-product" }}
        canUpdate
        outcome={null}
      />,
    );

    const input = screen.getByLabelText("Title") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "Headphones Pro" } });

    const dirtyCall = mockUseContextBar.mock.calls.at(-1)?.[0];
    expect(dirtyCall?.dirty).toBe(true);

    await act(async () => {
      await dirtyCall?.onSave();
    });
    expect(mockSubmit).toHaveBeenCalledTimes(1);

    act(() => {
      dirtyCall?.onDiscard?.();
    });
    expect(input.value).toBe("Headphones");
    expect(mockUseContextBar.mock.calls.at(-1)?.[0]?.dirty).toBe(false);
  });

  it("keeps ContextBar non-dirty and blocks save when canUpdate is false", async () => {
    render(
      <QuickListingEditForm
        detail={baseDetail}
        updateLink={{ href: "/workflows/update-sellable-product" }}
        canUpdate={false}
        outcome={null}
      />,
    );

    const latest = mockUseContextBar.mock.calls.at(-1)?.[0];
    expect(latest?.dirty).toBe(false);
    await expect(latest?.onSave()).rejects.toThrow("Listing cannot be updated.");
    expect(mockSubmit).not.toHaveBeenCalled();
  });
});
