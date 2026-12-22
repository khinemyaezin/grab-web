import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import QuickListingCreatePage from "./quick-listing-create-page";
import type { QuickListingLifecycleEvent } from "@/features/products/types";

const mockUseRoot = vi.fn();
const mockUseQuickListingContext = vi.fn();
const mockEmit = vi.fn();
const mockSubscribe = vi.fn(() => () => undefined);

vi.mock("@/features/products/api/use-root", () => ({
  useRoot: () => mockUseRoot(),
}));

vi.mock("@/features/products/api/use-quick-listing", () => ({
  useQuickListingContext: (...args: unknown[]) => mockUseQuickListingContext(...args),
}));

vi.mock("@khinemyaezin/seller-ui", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@khinemyaezin/seller-ui")>();
  return {
    ...actual,
    usePlatform: () => ({ events: { emit: mockEmit, subscribe: mockSubscribe } }),
  };
});

vi.mock("./quick-listing-create-form", () => ({
  QuickListingCreateForm: ({
    isReady,
    onLifecycleEvent,
  }: {
    isReady: boolean;
    onLifecycleEvent?: (event: QuickListingLifecycleEvent) => void;
  }) => (
    <div>
      <span>quick-listing-create-form:{String(isReady)}</span>
      <button
        type="button"
        onClick={() =>
          onLifecycleEvent?.({
            type: "created",
            productId: "prod-99",
            published: true,
            publicStorePath: "/store/test",
          })
        }
      >
        trigger-created
      </button>
    </div>
  ),
}));

describe("QuickListingCreatePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseQuickListingContext.mockReturnValue({
      data: {
        provisioningReadiness: "READY",
        currencyCode: "MMK",
        currencyScale: 0,
        homeDispatchLocationId: "loc-1",
        homeDispatchRouted: true,
        publicStorePath: "/store/test",
      },
      isLoading: false,
      isError: false,
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("renders unavailable message when quick-listing links are missing", () => {
    mockUseRoot.mockReturnValue({
      data: {},
      isLoading: false,
      isError: false,
    });

    render(
      <MemoryRouter>
        <QuickListingCreatePage />
      </MemoryRouter>,
    );

    expect(screen.getByText("Quick listing is not available.")).toBeTruthy();
    expect(screen.queryByText(/quick-listing-create-form/)).toBeNull();
  });

  it("renders the quick-listing form and transitions to outcome card on created event", () => {
    mockUseRoot.mockReturnValue({
      data: {
        createSellableProduct: { href: "/workflows/create-sellable-product" },
        getQuickListingContext: { href: "/catalog/quick-listing-context" },
      },
      isLoading: false,
      isError: false,
    });

    render(
      <MemoryRouter initialEntries={["/products/quick-list"]}>
        <QuickListingCreatePage />
      </MemoryRouter>,
    );

    expect(screen.getByText("List an Item")).toBeTruthy();
    expect(screen.getByText("quick-listing-create-form:true")).toBeTruthy();

    fireEvent.click(screen.getByText("trigger-created"));

    expect(screen.getByText("Your item is live")).toBeTruthy();
    expect(mockEmit).toHaveBeenCalledWith(
      "shell:toast:v1",
      expect.objectContaining({ type: "success", message: "Item published to your store" }),
    );

    fireEvent.click(screen.getByText("List another item"));
    expect(screen.getByText("quick-listing-create-form:true")).toBeTruthy();
  });
});
