import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { useQuickListingUpdateSubmit } from "./use-quick-listing-update-submit";
import type { QuickListingDetailResponse, QuickListingFormValue } from "@/features/products/types";

const mockGetValues = vi.fn();
const mockSetError = vi.fn();
const mockClearErrors = vi.fn();
const mockStage = vi.fn();
const mockExecute = vi.fn();
const mockResetCommand = vi.fn();
const mockInvalidateProductQueries = vi.fn();
const mockQueryClient = {};

vi.mock("react-hook-form", () => ({
  useFormContext: () => ({
    getValues: mockGetValues,
    setError: mockSetError,
    clearErrors: mockClearErrors,
  }),
}));

vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => mockQueryClient,
}));

vi.mock("@/features/products/api/use-products", () => ({
  invalidateProductQueries: (...args: unknown[]) => mockInvalidateProductQueries(...args),
}));

vi.mock("@/features/products/use-product-media-sync", () => ({
  useProductMediaSync: () => ({ stage: mockStage }),
}));

vi.mock("@/features/products/use-update-sellable-product-command", () => ({
  useUpdateSellableProductCommand: () => ({
    execute: mockExecute,
    reset: mockResetCommand,
    isPending: false,
  }),
}));

vi.mock("@/features/products/use-workflow-awaiter", () => ({
  WorkflowTimeoutError: class WorkflowTimeoutError extends Error {},
}));

const detail: QuickListingDetailResponse = {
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

const formValues: QuickListingFormValue = {
  title: "Headphones Pro",
  category: { id: "cat-1", name: "Audio" },
  condition: "NEW",
  conditionNote: "",
  status: "ACTIVE",
  priceAmount: "50000",
  quantity: "2",
  description: "Brand new",
  barcode: "",
  medias: [
    {
      id: "m1",
      url: "https://cdn/1.jpg",
      storageKey: "staged/1.jpg",
      contentType: "image/jpeg",
      rank: 0,
    },
  ],
};

describe("useQuickListingUpdateSubmit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetValues.mockImplementation((name?: string) =>
      name === "medias" ? formValues.medias : formValues,
    );
    mockStage.mockResolvedValue({ status: "skipped" });
    mockExecute.mockResolvedValue({ productId: "prod-1" });
    mockInvalidateProductQueries.mockResolvedValue(undefined);
  });

  it("stages media, executes shared update command, invalidates queries, and emits updated", async () => {
    const onLifecycleEvent = vi.fn();
    const { result } = renderHook(() =>
      useQuickListingUpdateSubmit({
        link: { href: "/workflows/update-sellable-product" },
        detail,
        onLifecycleEvent,
      }),
    );

    await result.current.submit(true);

    expect(mockStage).toHaveBeenCalled();
    expect(mockExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: "prod-1",
        expectedProductVersion: 2,
        product: expect.objectContaining({ name: "Headphones Pro", status: "ACTIVE" }),
      }),
    );
    expect(mockInvalidateProductQueries).toHaveBeenCalledWith(mockQueryClient, "prod-1");
    expect(onLifecycleEvent).toHaveBeenCalledWith({
      type: "updated",
      productId: "prod-1",
      published: true,
      publicStorePath: "/store/alice",
    });
  });

  it("emits timedOut and resets command on workflow timeout", async () => {
    const { WorkflowTimeoutError } = await import("@/features/products/use-workflow-awaiter");
    mockExecute.mockRejectedValue(new WorkflowTimeoutError("Timed out"));
    const onLifecycleEvent = vi.fn();

    const { result } = renderHook(() =>
      useQuickListingUpdateSubmit({
        link: { href: "/workflows/update-sellable-product" },
        detail,
        onLifecycleEvent,
      }),
    );

    await expect(result.current.submit(false)).rejects.toThrow(WorkflowTimeoutError);
    expect(mockResetCommand).toHaveBeenCalled();
    expect(onLifecycleEvent).toHaveBeenCalledWith({ type: "timedOut" });
  });
});
