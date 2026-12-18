import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SellerApiLinks } from "@khinemyaezin/seller-api";
import { PlatformProvider } from "@khinemyaezin/seller-ui";
import type { PlatformApiClient, SellerPlatform } from "@khinemyaezin/seller-contracts";
import {
  useAcceptInvitation,
  useAcceptInvitationByToken,
  useAcceptInvitationByTokenLink,
  useAssignableAuthorities,
  useCreateRole,
  useInviteMember,
  useMerchantMembers,
  useMerchantRoles,
  useMerchantRolesPage,
  useRemoveMember,
  useRemoveRole,
  useUpdateMemberRole,
  useUpdateRole,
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
    expect(mockFollowLink).toHaveBeenCalledWith({ href: "/api/v1/merchants/mer-1/members" }, "GET");
  });

  it("does not execute roles query when link is missing", () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { result } = renderHook(() => useMerchantRoles(undefined, "mer-1"), {
      wrapper: createWrapper(queryClient),
    });

    expect(result.current.fetchStatus).toBe("idle");
    expect(mockFollowLink).not.toHaveBeenCalled();
  });

  it("fetches paginated and filtered merchant roles via useMerchantRolesPage", async () => {
    mockFollowLink.mockResolvedValueOnce({
      _embedded: {
        roleResponseList: [{ code: "CATALOG_EDITOR", name: "Catalog Editor", authorities: [] }],
      },
      page: { number: 1, size: 10, totalElements: 15, totalPages: 2 },
    });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const rolesLink = {
      href: "/api/v1/merchants/mer-1/roles{?name,page,size}",
      templated: true,
    };

    const { result } = renderHook(
      () => useMerchantRolesPage(rolesLink, "mer-1", { name: "catalog", page: 1, size: 10 }),
      { wrapper: createWrapper(queryClient) },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.roles).toHaveLength(1);
    expect(result.current.data?.page).toEqual({
      number: 1,
      size: 10,
      totalElements: 15,
      totalPages: 2,
    });
    expect(mockFollowLink).toHaveBeenCalledWith(rolesLink, "GET", undefined, {
      name: "catalog",
      page: "1",
      size: "10",
    });
  });

  it("fetches assignable authorities via select when link and merchantId are provided", async () => {
    mockFollowLink.mockResolvedValueOnce({
      _embedded: {
        sellerAuthorityOptionResponseList: [
          { code: "PRODUCT_READ", moduleKey: "catalog", name: "Read products", description: null },
        ],
      },
    });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { result } = renderHook(
      () =>
        useAssignableAuthorities({ href: "/api/v1/merchants/mer-1/roles/authorities" }, "mer-1"),
      { wrapper: createWrapper(queryClient) },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(1);
  });

  it("invalidates merchant members queries on invite, update role, and remove", async () => {
    mockFollowLink
      .mockResolvedValueOnce({ memberId: "mem-2" })
      .mockResolvedValueOnce({ memberId: "mem-2", role: "MERCHANT_ADMIN" })
      .mockResolvedValueOnce(undefined);
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const { result: inviteResult } = renderHook(() => useInviteMember("mer-1"), {
      wrapper: createWrapper(queryClient),
    });
    await inviteResult.current.mutateAsync({
      link: { href: "/api/v1/merchants/mer-1/access-invitations" },
      request: { email: "new@grab.test", role: "CATALOG_EDITOR" },
    });

    const { result: updateResult } = renderHook(() => useUpdateMemberRole("mer-1"), {
      wrapper: createWrapper(queryClient),
    });
    await updateResult.current.mutateAsync({
      link: { href: "/api/v1/merchants/mer-1/members/mem-2/role" },
      request: { role: "MERCHANT_ADMIN" },
    });

    const { result: removeResult } = renderHook(() => useRemoveMember("mer-1"), {
      wrapper: createWrapper(queryClient),
    });
    await removeResult.current.mutateAsync({
      link: { href: "/api/v1/merchants/mer-1/members/mem-2" },
    });

    expect(invalidateSpy).toHaveBeenCalledTimes(3);
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ["merchant-members", "mer-1"],
    });
  });

  it("executes createRole, updateRole, and removeRole and invalidates merchant roles queries", async () => {
    mockFollowLink
      .mockResolvedValueOnce({ code: "CATALOG_EDITOR" })
      .mockResolvedValueOnce({ code: "CATALOG_EDITOR", name: "Catalog Manager" })
      .mockResolvedValueOnce(undefined);
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const { result: createResult } = renderHook(() => useCreateRole("mer-1"), {
      wrapper: createWrapper(queryClient),
    });
    await createResult.current.mutateAsync({
      link: { href: "/api/v1/merchants/mer-1/roles" },
      request: {
        code: "CATALOG_EDITOR",
        name: "Catalog Editor",
        authorityCodes: ["PRODUCT_READ"],
      },
    });

    const { result: updateResult } = renderHook(() => useUpdateRole("mer-1"), {
      wrapper: createWrapper(queryClient),
    });
    await updateResult.current.mutateAsync({
      link: { href: "/api/v1/merchants/mer-1/roles/CATALOG_EDITOR" },
      request: {
        name: "Catalog Manager",
        description: "Manages products",
        active: true,
        authorityCodes: ["PRODUCT_READ", "PRODUCT_WRITE"],
      },
    });

    const { result: removeResult } = renderHook(() => useRemoveRole("mer-1"), {
      wrapper: createWrapper(queryClient),
    });
    await removeResult.current.mutateAsync({
      link: { href: "/api/v1/merchants/mer-1/roles/CATALOG_EDITOR" },
    });

    expect(mockFollowLink).toHaveBeenNthCalledWith(
      2,
      { href: "/api/v1/merchants/mer-1/roles/CATALOG_EDITOR" },
      "PUT",
      {
        name: "Catalog Manager",
        description: "Manages products",
        active: true,
        authorityCodes: ["PRODUCT_READ", "PRODUCT_WRITE"],
      },
    );
    expect(mockFollowLink).toHaveBeenNthCalledWith(
      3,
      { href: "/api/v1/merchants/mer-1/roles/CATALOG_EDITOR" },
      "DELETE",
    );
    expect(invalidateSpy).toHaveBeenCalledTimes(3);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["merchant-roles", "mer-1"] });
  });

  it("accepts invitations directly and by token using { link, request? } variables", async () => {
    mockFollowLink
      .mockResolvedValueOnce({
        _embedded: { merchantInvitationResponseList: [] },
        _links: {
          [SellerApiLinks.session.acceptAccessInvitationByToken]: {
            href: "/api/v1/identity/session/access-invitations/acceptance",
          },
        },
      })
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce({ memberId: "mem-2", status: "ACTIVE" });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const { result: linkResult } = renderHook(
      () => useAcceptInvitationByTokenLink({ href: "/api/v1/identity/session/access-invitations" }),
      { wrapper: createWrapper(queryClient) },
    );

    await waitFor(() => expect(linkResult.current.isSuccess).toBe(true));
    expect(linkResult.current.data).toEqual({
      href: "/api/v1/identity/session/access-invitations/acceptance",
    });

    const { result: acceptResult } = renderHook(() => useAcceptInvitation(), {
      wrapper: createWrapper(queryClient),
    });
    await acceptResult.current.mutateAsync({
      link: { href: "/api/v1/identity/session/access-invitations/mem-2/acceptance" },
    });

    const { result: acceptByTokenResult } = renderHook(() => useAcceptInvitationByToken(), {
      wrapper: createWrapper(queryClient),
    });
    await acceptByTokenResult.current.mutateAsync({
      link: linkResult.current.data!,
      request: { acceptanceToken: "tok-abc" },
    });

    expect(mockFollowLink).toHaveBeenCalledWith(
      { href: "/api/v1/identity/session/access-invitations/mem-2/acceptance" },
      "POST",
    );
    expect(mockFollowLink).toHaveBeenCalledWith(
      { href: "/api/v1/identity/session/access-invitations/acceptance" },
      "POST",
      { acceptanceToken: "tok-abc" },
    );
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ["my-merchant-invitations"],
    });
  });
});
