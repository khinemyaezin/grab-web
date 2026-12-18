import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { useCurrentMerchantId } from "./use-current-merchant-id";

let mockSnapshot: unknown = { status: "anonymous" };

vi.mock("@khinemyaezin/seller-ui", () => ({
  useSessionSnapshot: () => mockSnapshot,
}));

describe("useCurrentMerchantId", () => {
  beforeEach(() => {
    mockSnapshot = { status: "anonymous" };
  });

  it("returns undefined when session is not authenticated", () => {
    const { result } = renderHook(() => useCurrentMerchantId());
    expect(result.current).toBeUndefined();
  });

  it("returns merchant scopeId when authenticated with merchant.account context", () => {
    mockSnapshot = {
      status: "authenticated",
      user: {
        currentAccessContext: {
          scopeKey: "merchant.account",
          scopeId: "mer-123",
        },
      },
      roles: [],
      permissions: [],
    };

    const { result } = renderHook(() => useCurrentMerchantId());
    expect(result.current).toBe("mer-123");
  });

  it("returns undefined for wildcard or non-merchant scopes", () => {
    mockSnapshot = {
      status: "authenticated",
      user: {
        currentAccessContext: {
          scopeKey: "merchant.account",
          scopeId: "*",
        },
      },
      roles: [],
      permissions: [],
    };
    expect(renderHook(() => useCurrentMerchantId()).result.current).toBeUndefined();

    mockSnapshot = {
      status: "authenticated",
      user: {
        currentAccessContext: {
          scopeKey: "platform.global",
          scopeId: "global-1",
        },
      },
      roles: [],
      permissions: [],
    };
    expect(renderHook(() => useCurrentMerchantId()).result.current).toBeUndefined();
  });
});
