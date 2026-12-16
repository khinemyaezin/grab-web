import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PlatformProvider } from "@khinemyaezin/seller-ui";
import type { PlatformApiClient, SellerPlatform } from "@khinemyaezin/seller-contracts";
import {
  useInviteMember,
  useMerchantMembers,
  useMerchantRoles,
} from "./use-staff";

const mockFollowLink = vi.fn();

const mockPlatform = {
  api: {
    followLink: mockFollowLink,
    request: vi.fn(),
    withConfig: vi.fn(),
  } as unknown as PlatformApiClient,
} as unknown as SellerPlatform;

function createWrapper(queryClient: QueryClient) {
  return ({ children }: { children: ReactNode }) => (
    <PlatformProvider platform={mockPlatform}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </PlatformProvider>
  );
}

describe("use-staff hooks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetches merchant members when link and merchantId are provided", async () => {
    mockFollowLink.mockResolvedValueOnce({
      _embedded: {
        merchantMemberResponseList: [{ memberId: "mem-1", email: "a@grab.test" }],
      },
    });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { result } = renderHook(
      () => useMerchantMembers({ href: "/api/v1/merchants/mer-1/members" }, "mer-1"),
      { wrapper: createWrapper(queryClient) },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(1);
    expect(mockFollowLink).toHaveBeenCalledWith(
      { href: "/api/v1/merchants/mer-1/members" },
      "GET",
    );
  });

  it("does not execute roles query when link is missing", () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { result } = renderHook(() => useMerchantRoles(undefined, "mer-1"), {
      wrapper: createWrapper(queryClient),
    });

    expect(result.current.fetchStatus).toBe("idle");
    expect(mockFollowLink).not.toHaveBeenCalled();
  });

  it("invalidates merchant members queries on successful invite", async () => {
    mockFollowLink.mockResolvedValueOnce({ memberId: "mem-2" });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const { result } = renderHook(
      () => useInviteMember({ href: "/api/v1/merchants/mer-1/members" }, "mer-1"),
      { wrapper: createWrapper(queryClient) },
    );

    await result.current.mutateAsync({ email: "new@grab.test", role: "CATALOG_EDITOR" });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ["merchant-members", "mer-1"],
    });
  });
});
