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
    [SellerApiLinks.merchantRole.grantAuthority]: {
      href: "/api/v1/merchants/mer-1/roles/CATALOG_EDITOR/authorities/{authorityCode}",
      templated: true,
    },
    [SellerApiLinks.merchantRole.revokeAuthority]: {
      href: "/api/v1/merchants/mer-1/roles/CATALOG_EDITOR/authorities/{authorityCode}",
      templated: true,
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

  it("grants added and revokes removed authorities and invalidates roles query once", async () => {
    mockFollowLink.mockResolvedValue(undefined);
    const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
    const onLifecycleEvent = vi.fn();

    const { result } = renderHook(
      () => useRoleEditSubmit({ merchantId: "mer-1", role: customRole, onLifecycleEvent }),
      { wrapper: createWrapper(queryClient) },
    );

    await result.current.submit({ authorityCodes: ["PRODUCT_READ", "PRODUCT_WRITE"] });

    expect(mockFollowLink).toHaveBeenNthCalledWith(
      1,
      {
        href: "/api/v1/merchants/mer-1/roles/CATALOG_EDITOR/authorities/PRODUCT_WRITE",
        templated: true,
      },
      "POST",
    );
    expect(mockFollowLink).toHaveBeenNthCalledWith(
      2,
      {
        href: "/api/v1/merchants/mer-1/roles/CATALOG_EDITOR/authorities/ORDER_READ",
        templated: true,
      },
      "DELETE",
    );
    expect(invalidateSpy).toHaveBeenCalledTimes(1);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["merchant-roles", "mer-1"] });
    expect(onLifecycleEvent).toHaveBeenCalledWith({
      type: "authorityUpdated",
      roleName: "Catalog Editor",
    });
  });

  it("still invalidates roles cache after a partial failure and emits authorityUpdateFailed", async () => {
    mockFollowLink
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new ApiError(500, "Server Error", { detail: "Revoke failed" }));
    const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
    const onLifecycleEvent = vi.fn();

    const { result } = renderHook(
      () => useRoleEditSubmit({ merchantId: "mer-1", role: customRole, onLifecycleEvent }),
      { wrapper: createWrapper(queryClient) },
    );

    await expect(
      result.current.submit({ authorityCodes: ["PRODUCT_READ", "PRODUCT_WRITE"] }),
    ).rejects.toThrow();

    expect(invalidateSpy).toHaveBeenCalledTimes(1);
    expect(onLifecycleEvent).toHaveBeenCalledWith({
      type: "authorityUpdateFailed",
      message: "API Error: 500 Server Error",
    });
  });
});
