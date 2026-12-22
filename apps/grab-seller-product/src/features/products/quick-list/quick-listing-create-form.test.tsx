import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { UseContextBarOptions } from "@khinemyaezin/seller-ui";
import { QuickListingCreateForm } from "./quick-listing-create-form";

const mockSubmit = vi.fn();
const mockUseContextBar = vi.fn<(options: UseContextBarOptions) => void>();

vi.mock("./use-quick-listing-create-submit", () => ({
  useQuickListingCreateSubmit: () => ({ submit: mockSubmit }),
}));

vi.mock("@/features/products/ui/quick-listing-details-fieldset", async () => {
  const { Controller, useFormContext } = await import("react-hook-form");
  return {
    QuickListingDetailsFieldSet: () => {
      const { control, register, formState } = useFormContext();
      return (
        <div>
          <input aria-label="Title" {...register("title", { required: "Title is required." })} />
          {formState.errors.title ? <span>{String(formState.errors.title.message)}</span> : null}
          <Controller
            control={control}
            name="category"
            rules={{
              validate: (value) => (value?.id ? true : "Select an eligible category."),
            }}
            render={({ field, fieldState }) => (
              <div>
                <button
                  type="button"
                  onClick={() => field.onChange({ id: "cat-1", name: "Audio" })}
                >
                  Select Audio Category
                </button>
                {fieldState.invalid ? <span>{fieldState.error?.message}</span> : null}
              </div>
            )}
          />
        </div>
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

describe("QuickListingCreateForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSubmit.mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
  });

  it("registers useContextBar without inline submit buttons and defaults status to Active", () => {
    render(
      <QuickListingCreateForm
        createLink={{ href: "/workflows/create-sellable-product" }}
        isReady
      />,
    );

    expect(screen.queryByRole("button", { name: /Save as Draft/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /Publish to My Store now/i })).toBeNull();
    expect(screen.getByLabelText("Status")).toHaveTextContent("Active");

    const latest = mockUseContextBar.mock.calls.at(-1)?.[0];
    expect(latest).toMatchObject({
      dirty: false,
      groupId: "quick-listing-new",
      label: "New Listing",
    });
  });

  it("marks dirty on edit, submits on ContextBar save, and resets on discard", async () => {
    render(
      <QuickListingCreateForm
        createLink={{ href: "/workflows/create-sellable-product" }}
        isReady
      />,
    );

    const input = screen.getByLabelText("Title") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "Vintage Camera" } });
    fireEvent.click(screen.getByRole("button", { name: "Select Audio Category" }));

    const dirtyCall = mockUseContextBar.mock.calls.at(-1)?.[0];
    expect(dirtyCall?.dirty).toBe(true);

    await act(async () => {
      await dirtyCall?.onSave();
    });
    expect(mockSubmit).toHaveBeenCalledTimes(1);

    act(() => {
      dirtyCall?.onDiscard?.();
    });
    expect(input.value).toBe("");
    expect(mockUseContextBar.mock.calls.at(-1)?.[0]?.dirty).toBe(false);
  });

  it("clears field errors immediately when valid values are provided after a failed save", async () => {
    render(
      <QuickListingCreateForm
        createLink={{ href: "/workflows/create-sellable-product" }}
        isReady
      />,
    );

    const initialCall = mockUseContextBar.mock.calls.at(-1)?.[0];
    await act(async () => {
      await expect(initialCall?.onSave()).rejects.toThrow("Form validation failed");
    });

    expect(screen.getByText("Title is required.")).toBeInTheDocument();
    expect(screen.getByText("Select an eligible category.")).toBeInTheDocument();

    await act(async () => {
      fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Headphones" } });
      fireEvent.click(screen.getByRole("button", { name: "Select Audio Category" }));
    });

    expect(screen.queryByText("Title is required.")).toBeNull();
    expect(screen.queryByText("Select an eligible category.")).toBeNull();
  });

  it("throws from onSave when validation fails or store setup is not ready", async () => {
    render(
      <QuickListingCreateForm
        createLink={{ href: "/workflows/create-sellable-product" }}
        isReady={false}
      />,
    );

    const notReadyCall = mockUseContextBar.mock.calls.at(-1)?.[0];
    expect(notReadyCall?.dirty).toBe(false);
    await expect(notReadyCall?.onSave()).rejects.toThrow("Store setup is still in progress.");
    expect(mockSubmit).not.toHaveBeenCalled();

    cleanup();
    render(
      <QuickListingCreateForm
        createLink={{ href: "/workflows/create-sellable-product" }}
        isReady
      />,
    );

    const invalidCall = mockUseContextBar.mock.calls.at(-1)?.[0];
    await expect(invalidCall?.onSave()).rejects.toThrow("Form validation failed");
    expect(mockSubmit).not.toHaveBeenCalled();
  });
});
