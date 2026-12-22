import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import QuickListingEditPage from "./quick-listing-edit-page";

const mockUseRoot = vi.fn();
const mockNavigate = vi.fn();

vi.mock("react-router", async () => {
  const actual = await vi.importActual<typeof import("react-router")>("react-router");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("@/features/products/api/use-root", () => ({
  useRoot: () => mockUseRoot(),
}));

vi.mock("@khinemyaezin/seller-ui", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@khinemyaezin/seller-ui")>();
  return {
    ...actual,
    useShellBreadcrumb: vi.fn(),
    usePlatform: () => ({ events: { emit: vi.fn() } }),
  };
});

vi.mock("./quick-listing-edit-view", () => ({
  QuickListingEditView: ({
    productId,
    onUnsupportedProduct,
  }: {
    productId: string;
    onUnsupportedProduct?: () => void;
  }) => (
    <div>
      <span>quick-listing-edit-view:{productId}</span>
      <button type="button" onClick={() => onUnsupportedProduct?.()}>
        unsupported
      </button>
    </div>
  ),
}));

describe("QuickListingEditPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("shows fallback message when quick-listing edit links are missing", () => {
    mockUseRoot.mockReturnValue({
      data: {},
      isLoading: false,
      isError: false,
    });

    render(
      <MemoryRouter initialEntries={["/products/quick-list/prod-1"]}>
        <Routes>
          <Route path="/products/quick-list/:productId" element={<QuickListingEditPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText("This item cannot be edited.")).toBeTruthy();
  });

  it("renders QuickListingEditView and redirects to full product edit when unsupported", () => {
    mockUseRoot.mockReturnValue({
      data: {
        getQuickListing: { href: "/catalog/products/{productId}/quick-listing", templated: true },
        updateSellableProduct: { href: "/workflows/update-sellable-product" },
      },
      isLoading: false,
      isError: false,
    });

    render(
      <MemoryRouter initialEntries={["/products/quick-list/prod-1"]}>
        <Routes>
          <Route path="/products/quick-list/:productId" element={<QuickListingEditPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText("quick-listing-edit-view:prod-1")).toBeTruthy();
    screen.getByText("unsupported").click();
    expect(mockNavigate).toHaveBeenCalledWith("../prod-1", { replace: true });
  });
});
