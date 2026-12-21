import { describe, expect, it, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useProductVariantEditEvents } from "./use-product-variant-edit-events";

const mockNavigate = vi.fn();
const mockEmit = vi.fn();

vi.mock("react-router", () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock("@khinemyaezin/seller-ui", () => ({
  usePlatform: () => ({
    events: {
      emit: mockEmit,
    },
  }),
}));

describe("useProductVariantEditEvents", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("navigates back to the product page after deleting a variant", () => {
    const { result } = renderHook(() => useProductVariantEditEvents());

    result.current.handleEvent({ type: "deleted" });

    expect(mockEmit).toHaveBeenCalledWith("shell:toast:v1", {
      type: "success",
      message: "Variant deleted successfully",
      description: undefined,
      position: "top-center",
    });
    expect(mockNavigate).toHaveBeenCalledWith("../..", {
      relative: "path",
      replace: true,
    });
  });
});
