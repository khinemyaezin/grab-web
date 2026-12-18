import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApiError, SellerApiLinks } from "@khinemyaezin/seller-api";
import { PlatformProvider } from "@khinemyaezin/seller-ui";
import type { PlatformApiClient, SellerPlatform } from "@khinemyaezin/seller-contracts";
import type { MerchantRoleItem } from "@/features/staff/types";
import { useRoleEditSubmit } from "./use-role-edit-submit";

const mockFollowLink = vi.fn();
const mockPlatform = {
  api: {
    followLink: mockFollowLink,
    request: vi.fn(),
    withConfig: vi.fn(),
  } as unknown as PlatformApiClient,
} as unknown as SellerPlatform;

const customRole: MerchantRoleItem = {
  code: "CATALOG_EDITOR",
  name: "Catalog Editor",
  description: null,
  kind: "CUSTOM",
  active: true,
  assignable: true,
  authorities: ["PRODUCT_READ", "ORDER_READ"],
  _links: {
    [SellerApiLinks.merchantRole.updateRole]: {
      href: "/api/v1/merchants/mer-1/roles/CATALOG_EDITOR",
    },
  },
};

function createWrapper(queryClient: QueryClient) {
  return ({ children }: { children: ReactNode }) => (
    <PlatformProvider platform={mockPlatform}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </PlatformProvider>
  );
}

describe("useRoleEditSubmit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("submits batch PUT role update, invalidates roles query, and emits roleUpdated", async () => {
    mockFollowLink.mockResolvedValue({
      ...customRole,
      name: "Catalog Manager",
      description: "Manages products",
      active: false,
      authorities: ["PRODUCT_READ", "PRODUCT_WRITE"],
    });
    const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
    const onLifecycleEvent = vi.fn();

    const { result } = renderHook(
      () => useRoleEditSubmit({ merchantId: "mer-1", role: customRole, onLifecycleEvent }),
      { wrapper: createWrapper(queryClient) },
    );

    await result.current.submit({
      name: "  Catalog Manager  ",
      description: "  Manages products  ",
      active: false,
      authorityCodes: ["PRODUCT_READ", "PRODUCT_WRITE"],
    });

    expect(mockFollowLink).toHaveBeenCalledTimes(1);
    expect(mockFollowLink).toHaveBeenCalledWith(
      { href: "/api/v1/merchants/mer-1/roles/CATALOG_EDITOR" },
      "PUT",
      {
        name: "Catalog Manager",
        description: "Manages products",
        active: false,
        authorityCodes: ["PRODUCT_READ", "PRODUCT_WRITE"],
      },
    );
    expect(invalidateSpy).toHaveBeenCalledTimes(1);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["merchant-roles", "mer-1"] });
    expect(onLifecycleEvent).toHaveBeenCalledWith({
      type: "roleUpdated",
      roleName: "Catalog Manager",
    });
  });

  it("emits roleUpdateFailed and rethrows when batch update fails", async () => {
    mockFollowLink.mockRejectedValueOnce(
      new ApiError(500, "Server Error", { detail: "Update failed" }),
    );
    const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const onLifecycleEvent = vi.fn();

    const { result } = renderHook(
      () => useRoleEditSubmit({ merchantId: "mer-1", role: customRole, onLifecycleEvent }),
      { wrapper: createWrapper(queryClient) },
    );

    await expect(
      result.current.submit({
        name: "Catalog Editor",
        description: "",
        active: true,
        authorityCodes: ["PRODUCT_READ", "PRODUCT_WRITE"],
      }),
    ).rejects.toThrow();

    expect(onLifecycleEvent).toHaveBeenCalledWith({
      type: "roleUpdateFailed",
      message: "API Error: 500 Server Error",
    });
  });
});
