import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { useQuickListingCreateSubmit } from "./use-quick-listing-create-submit";
import type { QuickListingFormValue } from "@/features/products/types";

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

vi.mock("@/features/products/use-create-sellable-product-command", () => ({
  useCreateSellableProductCommand: () => ({
    execute: mockExecute,
    reset: mockResetCommand,
    isPending: false,
  }),
}));

vi.mock("@/features/products/use-workflow-awaiter", () => ({
  WorkflowTimeoutError: class WorkflowTimeoutError extends Error {},
}));

const formValues: QuickListingFormValue = {
  title: "Vintage Camera",
  category: { id: "cat-1", name: "Cameras" },
  condition: "USED",
  conditionNote: "Clean lens",
  status: "ACTIVE",
  priceAmount: "25000",
  quantity: "1",
  description: "",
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

const context = {
  currencyCode: "MMK",
  homeDispatchLocationId: "loc-home",
  websiteSalesChannelId: "sc-web",
};

describe("useQuickListingCreateSubmit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetValues.mockImplementation((name?: string) =>
      name === "medias" ? formValues.medias : formValues,
    );
    mockStage.mockResolvedValue({ status: "synced" });
    mockExecute.mockResolvedValue({ productId: "prod-1" });
    mockInvalidateProductQueries.mockResolvedValue(undefined);
  });

  it("stages media, executes shared create command, invalidates queries, and emits created", async () => {
    const order: string[] = [];
    mockStage.mockImplementation(async () => {
      order.push("stage");
      return { status: "synced" };
    });
    mockExecute.mockImplementation(async () => {
      order.push("create");
      return { productId: "prod-1" };
    });
    const onLifecycleEvent = vi.fn();

    const { result } = renderHook(() =>
      useQuickListingCreateSubmit({
        link: { href: "/workflows/create-sellable-product" },
        context,
        publicStorePath: "/store/alice",
        onLifecycleEvent,
      }),
    );

    await result.current.submit(true);

    expect(order).toEqual(["stage", "create"]);
    expect(mockExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        product: expect.objectContaining({ name: "Vintage Camera", status: "ACTIVE" }),
      }),
    );
    expect(mockInvalidateProductQueries).toHaveBeenCalledWith(mockQueryClient, "prod-1");
    expect(onLifecycleEvent).toHaveBeenCalledWith({
      type: "created",
      productId: "prod-1",
      published: true,
      publicStorePath: "/store/alice",
    });
  });

  it("sets manual media error and skips command when no photos are present", async () => {
    mockGetValues.mockImplementation((name?: string) =>
      name === "medias" ? [] : { ...formValues, medias: [] },
    );
    const { result } = renderHook(() =>
      useQuickListingCreateSubmit({
        link: { href: "/workflows/create-sellable-product" },
        context,
      }),
    );

    await result.current.submit(false);

    expect(mockSetError).toHaveBeenCalledWith("medias", {
      type: "manual",
      message: "Upload at least one photo.",
    });
    expect(mockStage).not.toHaveBeenCalled();
    expect(mockExecute).not.toHaveBeenCalled();
  });

  it("aborts and emits failed when media staging fails", async () => {
    mockStage.mockResolvedValue({
      status: "failed",
      error: new Error("Upload denied"),
    });
    const onLifecycleEvent = vi.fn();
    const { result } = renderHook(() =>
      useQuickListingCreateSubmit({
        link: { href: "/workflows/create-sellable-product" },
        context,
        onLifecycleEvent,
      }),
    );

    await expect(result.current.submit(true)).rejects.toThrow("Upload denied");
    expect(mockExecute).not.toHaveBeenCalled();
    expect(onLifecycleEvent).toHaveBeenCalledWith({
      type: "failed",
      message: "Upload denied",
    });
  });

  it("emits timedOut and resets command on workflow timeout", async () => {
    const { WorkflowTimeoutError } = await import("@/features/products/use-workflow-awaiter");
    mockExecute.mockRejectedValue(new WorkflowTimeoutError("Timed out"));
    const onLifecycleEvent = vi.fn();
    const { result } = renderHook(() =>
      useQuickListingCreateSubmit({
        link: { href: "/workflows/create-sellable-product" },
        context,
        onLifecycleEvent,
      }),
    );

    await expect(result.current.submit(true)).rejects.toThrow(WorkflowTimeoutError);
    expect(mockResetCommand).toHaveBeenCalled();
    expect(onLifecycleEvent).toHaveBeenCalledWith({ type: "timedOut" });
  });
});
