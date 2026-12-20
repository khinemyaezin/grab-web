import type { QueryClient } from "@tanstack/react-query";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchSessionLinks,
  resolveLink,
  SellerApiLinks,
  type HateoasLink,
  type PageInfo,
} from "@khinemyaezin/seller-api";
import { useApi } from "@khinemyaezin/seller-ui";
import { useIdentityEntryLink } from "@/app/account-entry-links";
import type {
  AcceptInvitationByTokenRequest,
  AssignableAuthoritiesCollection,
  AuthorityOptionItem,
  CreateRoleRequest,
  InviteMemberRequest,
  ListRolesRequest,
  MerchantInvitationItem,
  MerchantInvitationsCollection,
  MerchantMemberItem,
  MerchantMembersCollection,
  MerchantRoleItem,
  MerchantRolesCollection,
  UpdateMemberRoleRequest,
  UpdateRoleRequest,
} from "@/features/staff/types";
import { staffService } from "./staff";

const DEFAULT_STALE_TIME_MS = 5 * 60 * 1000;

export const staffQueryKeys = {
  members: (merchantId?: string, href?: string) =>
    href
      ? (["merchant-members", merchantId, href] as const)
      : (["merchant-members", merchantId] as const),
  roles: (merchantId?: string, href?: string, filter?: ListRolesRequest) => {
    if (href && filter) {
      return ["merchant-roles", merchantId, href, filter] as const;
    }
    if (href) {
      return ["merchant-roles", merchantId, href] as const;
    }
    return ["merchant-roles", merchantId] as const;
  },
  assignableAuthorities: (merchantId?: string, href?: string) =>
    href
      ? (["merchant-assignable-authorities", merchantId, href] as const)
      : (["merchant-assignable-authorities", merchantId] as const),
  myInvitations: (href?: string) =>
    href ? (["my-merchant-invitations", href] as const) : (["my-merchant-invitations"] as const),
  sessionLinks: (href?: string) =>
    href ? (["session-access-links", href] as const) : (["session-access-links"] as const),
};

export function invalidateMerchantMembersQueries(queryClient: QueryClient, merchantId?: string) {
  return queryClient.invalidateQueries({ queryKey: staffQueryKeys.members(merchantId) });
}

export function invalidateMerchantRolesQueries(queryClient: QueryClient, merchantId?: string) {
  return queryClient.invalidateQueries({ queryKey: staffQueryKeys.roles(merchantId) });
}

export function invalidateMyInvitationsQueries(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: staffQueryKeys.myInvitations() });
}

export function useSessionAccessInvitationsLink() {
  const api = useApi();
  const identityEntryLink = useIdentityEntryLink();

  return useQuery({
    queryKey: staffQueryKeys.sessionLinks(identityEntryLink?.href),
    queryFn: () => fetchSessionLinks(api, identityEntryLink!),
    select: (sessionLinks) => sessionLinks.listAccessInvitations,
    enabled: Boolean(identityEntryLink),
    staleTime: 60_000,
  });
}

export function useMerchantMembers(link?: HateoasLink, merchantId?: string) {
  const api = useApi();

  return useQuery<MerchantMembersCollection, Error, MerchantMemberItem[]>({
    queryKey: staffQueryKeys.members(merchantId, link?.href),
    queryFn: () => staffService.listMembers(api, link!),
    select: (response) =>
      response?._embedded?.merchantMemberResponseList ??
      response?._embedded?.merchantMemberResponses ??
      [],
    enabled: Boolean(link && merchantId),
    staleTime: DEFAULT_STALE_TIME_MS,
  });
}

export function useCreateMerchantAccessInvitationLink(link?: HateoasLink, merchantId?: string) {
  const api = useApi();

  return useQuery<MerchantMembersCollection, Error, HateoasLink | undefined>({
    queryKey: staffQueryKeys.members(merchantId, link?.href),
    queryFn: () => staffService.listMembers(api, link!),
    select: (response) =>
      resolveLink(response?._links, SellerApiLinks.merchantMember.createMerchantAccessInvitation),
    enabled: Boolean(link && merchantId),
    staleTime: DEFAULT_STALE_TIME_MS,
  });
}

export function useInviteMember(merchantId?: string) {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation<
    MerchantMemberItem,
    Error,
    { link: HateoasLink; request: InviteMemberRequest }
  >({
    mutationFn: ({ link, request }) => staffService.inviteMember(api, link, request),
    onSuccess: async () => {
      await invalidateMerchantMembersQueries(queryClient, merchantId);
    },
  });
}

export function useUpdateMemberRole(merchantId?: string) {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation<
    MerchantMemberItem,
    Error,
    { link: HateoasLink; request: UpdateMemberRoleRequest }
  >({
    mutationFn: ({ link, request }) => staffService.updateMemberRole(api, link, request),
    onSuccess: async () => {
      await invalidateMerchantMembersQueries(queryClient, merchantId);
    },
  });
}

export function useRemoveMember(merchantId?: string) {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation<void, Error, { link: HateoasLink }>({
    mutationFn: ({ link }) => staffService.removeMember(api, link),
    onSuccess: async () => {
      await invalidateMerchantMembersQueries(queryClient, merchantId);
    },
  });
}

export type MerchantRolesPage = {
  roles: MerchantRoleItem[];
  page?: PageInfo;
};

export function useMerchantRoles(link?: HateoasLink, merchantId?: string) {
  const api = useApi();

  return useQuery<MerchantRolesCollection, Error, MerchantRoleItem[]>({
    queryKey: staffQueryKeys.roles(merchantId, link?.href),
    queryFn: () => staffService.listRoles(api, link!),
    select: (response) =>
      response?._embedded?.roleResponseList ?? response?._embedded?.roleResponses ?? [],
    enabled: Boolean(link && merchantId),
    staleTime: DEFAULT_STALE_TIME_MS,
  });
}

export function useMerchantRolesPage(
  link?: HateoasLink,
  merchantId?: string,
  filter?: ListRolesRequest,
) {
  const api = useApi();

  return useQuery<MerchantRolesCollection, Error, MerchantRolesPage>({
    queryKey: staffQueryKeys.roles(merchantId, link?.href, filter),
    queryFn: () => staffService.listRoles(api, link!, filter),
    select: (response) => ({
      roles: response?._embedded?.roleResponseList ?? response?._embedded?.roleResponses ?? [],
      page: response?.page,
    }),
    enabled: Boolean(link && merchantId),
    placeholderData: (previousData) => previousData,
    staleTime: DEFAULT_STALE_TIME_MS,
  });
}

export function useCreateMerchantRoleLink(link?: HateoasLink, merchantId?: string) {
  const api = useApi();

  return useQuery<MerchantRolesCollection, Error, HateoasLink | undefined>({
    queryKey: staffQueryKeys.roles(merchantId, link?.href),
    queryFn: () => staffService.listRoles(api, link!),
    select: (response) => resolveLink(response?._links, SellerApiLinks.merchantRole.createRole),
    enabled: Boolean(link && merchantId),
    staleTime: DEFAULT_STALE_TIME_MS,
  });
}

export function useAssignableAuthoritiesLink(link?: HateoasLink, merchantId?: string) {
  const api = useApi();

  return useQuery<MerchantRolesCollection, Error, HateoasLink | undefined>({
    queryKey: staffQueryKeys.roles(merchantId, link?.href),
    queryFn: () => staffService.listRoles(api, link!),
    select: (response) =>
      resolveLink(response?._links, SellerApiLinks.merchantRole.listAssignableAuthorities),
    enabled: Boolean(link && merchantId),
    staleTime: DEFAULT_STALE_TIME_MS,
  });
}

export function useAssignableAuthorities(link?: HateoasLink, merchantId?: string) {
  const api = useApi();

  return useQuery<AssignableAuthoritiesCollection, Error, AuthorityOptionItem[]>({
    queryKey: staffQueryKeys.assignableAuthorities(merchantId, link?.href),
    queryFn: () => staffService.listAssignableAuthorities(api, link!),
    select: (response) =>
      response?._embedded?.sellerAuthorityOptionResponseList ??
      response?._embedded?.sellerAuthorityOptionResponses ??
      [],
    enabled: Boolean(link && merchantId),
    staleTime: DEFAULT_STALE_TIME_MS,
  });
}

export function useCreateRole(merchantId?: string) {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation<MerchantRoleItem, Error, { link: HateoasLink; request: CreateRoleRequest }>({
    mutationFn: ({ link, request }) => staffService.createRole(api, link, request),
    onSuccess: async () => {
      await invalidateMerchantRolesQueries(queryClient, merchantId);
    },
  });
}

export function useUpdateRole(merchantId?: string) {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation<MerchantRoleItem, Error, { link: HateoasLink; request: UpdateRoleRequest }>({
    mutationFn: ({ link, request }) => staffService.updateRole(api, link, request),
    onSuccess: async () => {
      await invalidateMerchantRolesQueries(queryClient, merchantId);
    },
  });
}

export function useRemoveRole(merchantId?: string) {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation<void, Error, { link: HateoasLink }>({
    mutationFn: ({ link }) => staffService.removeRole(api, link),
    onSuccess: async () => {
      await invalidateMerchantRolesQueries(queryClient, merchantId);
    },
  });
}

export function useMyPendingInvitations(link?: HateoasLink) {
  const api = useApi();

  return useQuery<MerchantInvitationsCollection, Error, MerchantInvitationItem[]>({
    queryKey: staffQueryKeys.myInvitations(link?.href),
    queryFn: () => staffService.listMyInvitations(api, link!),
    select: (response) =>
      response?._embedded?.merchantInvitationResponseList ??
      response?._embedded?.merchantInvitationResponses ??
      [],
    enabled: Boolean(link),
    staleTime: DEFAULT_STALE_TIME_MS,
  });
}

export function useAcceptInvitationByTokenLink(link?: HateoasLink) {
  const api = useApi();

  return useQuery<MerchantInvitationsCollection, Error, HateoasLink | undefined>({
    queryKey: staffQueryKeys.myInvitations(link?.href),
    queryFn: () => staffService.listMyInvitations(api, link!),
    select: (response) =>
      resolveLink(response?._links, SellerApiLinks.session.acceptAccessInvitationByToken),
    enabled: Boolean(link),
    staleTime: DEFAULT_STALE_TIME_MS,
  });
}

export function useAcceptInvitation() {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation<void, Error, { link: HateoasLink }>({
    mutationFn: ({ link }) => staffService.acceptInvitation(api, link),
    onSuccess: async () => {
      await invalidateMyInvitationsQueries(queryClient);
    },
  });
}

export function useAcceptInvitationByToken() {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation<
    MerchantMemberItem,
    Error,
    { link: HateoasLink; request: AcceptInvitationByTokenRequest }
  >({
    mutationFn: ({ link, request }) => staffService.acceptInvitationByToken(api, link, request),
    onSuccess: async () => {
      await invalidateMyInvitationsQueries(queryClient);
    },
  });
}
