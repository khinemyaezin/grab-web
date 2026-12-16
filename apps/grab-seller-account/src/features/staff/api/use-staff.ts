import type { QueryClient } from "@tanstack/react-query";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  resolveLink,
  resolveUrlTemplate,
  SellerApiLinks,
  type HateoasLink,
} from "@khinemyaezin/seller-api";
import { useApi } from "@khinemyaezin/seller-ui";
import type {
  AcceptInvitationByTokenPayload,
  AuthorityOptionItem,
  CreateRolePayload,
  InviteMemberPayload,
  MerchantInvitationItem,
  MerchantInvitationsCollection,
  MerchantMemberItem,
  MerchantRoleItem,
} from "@/features/staff/types";
import { staffService } from "./staff";

export const staffQueryKeys = {
  members: (merchantId?: string, href?: string) =>
    href
      ? (["merchant-members", merchantId, href] as const)
      : (["merchant-members", merchantId] as const),
  roles: (merchantId?: string, href?: string) =>
    href
      ? (["merchant-roles", merchantId, href] as const)
      : (["merchant-roles", merchantId] as const),
  assignableAuthorities: (merchantId?: string, href?: string) =>
    href
      ? (["merchant-assignable-authorities", merchantId, href] as const)
      : (["merchant-assignable-authorities", merchantId] as const),
  myInvitations: (href?: string) =>
    href ? (["my-merchant-invitations", href] as const) : (["my-merchant-invitations"] as const),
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

export function useMerchantMembers(link?: HateoasLink, merchantId?: string) {
  const api = useApi();

  return useQuery<MerchantMemberItem[]>({
    queryKey: staffQueryKeys.members(merchantId, link?.href),
    queryFn: async () => {
      const response = await staffService.listMembers(api, link!);
      return (
        response?._embedded?.merchantMemberResponseList ??
        response?._embedded?.merchantMemberResponses ??
        []
      );
    },
    enabled: Boolean(link && merchantId),
  });
}

export function useInviteMember(link?: HateoasLink, merchantId?: string) {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: InviteMemberPayload) => {
      if (!link) {
        throw new Error("Missing invite-merchant-member link");
      }
      return staffService.inviteMember(api, link, payload);
    },
    onSuccess: async () => {
      await invalidateMerchantMembersQueries(queryClient, merchantId);
    },
  });
}

export function useUpdateMemberRole(merchantId?: string) {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ member, role }: { member: MerchantMemberItem; role: string }) => {
      const updateLink = resolveLink(member._links, SellerApiLinks.merchantMember.updateRole);
      if (!updateLink) {
        throw new Error("Missing update-merchant-member-role link");
      }
      return staffService.updateMemberRole(api, updateLink, { role });
    },
    onSuccess: async () => {
      await invalidateMerchantMembersQueries(queryClient, merchantId);
    },
  });
}

export function useRemoveMember(merchantId?: string) {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (member: MerchantMemberItem) => {
      const removeLink = resolveLink(member._links, SellerApiLinks.merchantMember.removeMember);
      if (!removeLink) {
        throw new Error("Missing remove-merchant-member link");
      }
      await staffService.removeMember(api, removeLink);
    },
    onSuccess: async () => {
      await invalidateMerchantMembersQueries(queryClient, merchantId);
    },
  });
}

export function useMerchantRoles(link?: HateoasLink, merchantId?: string) {
  const api = useApi();

  return useQuery<MerchantRoleItem[]>({
    queryKey: staffQueryKeys.roles(merchantId, link?.href),
    queryFn: async () => {
      const response = await staffService.listRoles(api, link!);
      return response?._embedded?.roleResponseList ?? response?._embedded?.roleResponses ?? [];
    },
    enabled: Boolean(link && merchantId),
  });
}

export function useAssignableAuthorities(link?: HateoasLink, merchantId?: string) {
  const api = useApi();

  return useQuery<AuthorityOptionItem[]>({
    queryKey: staffQueryKeys.assignableAuthorities(merchantId, link?.href),
    queryFn: async () => {
      const response = await staffService.listAssignableAuthorities(api, link!);
      return (
        response?._embedded?.sellerAuthorityOptionResponseList ??
        response?._embedded?.sellerAuthorityOptionResponses ??
        []
      );
    },
    enabled: Boolean(link && merchantId),
  });
}

export function useCreateRole(link?: HateoasLink, merchantId?: string) {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateRolePayload) => {
      if (!link) {
        throw new Error("Missing create-merchant-role link");
      }
      return staffService.createRole(api, link, payload);
    },
    onSuccess: async () => {
      await invalidateMerchantRolesQueries(queryClient, merchantId);
    },
  });
}

export function useToggleRoleAuthority(merchantId?: string) {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      role,
      authorityCode,
      enabled,
    }: {
      role: MerchantRoleItem;
      authorityCode: string;
      enabled: boolean;
    }) => {
      const templateLink = enabled
        ? resolveLink(role._links, SellerApiLinks.merchantRole.grantAuthority)
        : resolveLink(role._links, SellerApiLinks.merchantRole.revokeAuthority);
      if (!templateLink) {
        throw new Error("Missing role authority mutation link");
      }
      const targetLink = resolveUrlTemplate({ authorityCode }, templateLink);
      if (enabled) {
        await staffService.grantRoleAuthority(api, targetLink);
      } else {
        await staffService.revokeRoleAuthority(api, targetLink);
      }
    },
    onSuccess: async () => {
      await invalidateMerchantRolesQueries(queryClient, merchantId);
    },
  });
}

export function useMyPendingInvitations(link?: HateoasLink) {
  const api = useApi();

  return useQuery<MerchantInvitationsCollection, Error, MerchantInvitationItem[]>({
    queryKey: staffQueryKeys.myInvitations(link?.href),
    queryFn: async () => staffService.listMyInvitations(api, link!),
    select: (response) =>
      response?._embedded?.merchantInvitationResponseList ??
      response?._embedded?.merchantInvitationResponses ??
      [],
    enabled: Boolean(link),
  });
}

export function useAcceptInvitationByTokenLink(link?: HateoasLink) {
  const api = useApi();

  return useQuery<MerchantInvitationsCollection, Error, HateoasLink | undefined>({
    queryKey: staffQueryKeys.myInvitations(link?.href),
    queryFn: async () => staffService.listMyInvitations(api, link!),
    select: (response) =>
      resolveLink(response?._links, SellerApiLinks.merchantMember.acceptInvitationByToken),
    enabled: Boolean(link),
  });
}

export function useAcceptInvitation() {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (invitation: MerchantInvitationItem) => {
      const acceptLink = resolveLink(
        invitation._links,
        SellerApiLinks.merchantMember.acceptInvitation,
      );
      if (!acceptLink) {
        throw new Error("Missing accept-merchant-member-invitation link");
      }
      return staffService.acceptInvitation(api, acceptLink);
    },
    onSuccess: async () => {
      await invalidateMyInvitationsQueries(queryClient);
    },
  });
}

export function useAcceptInvitationByToken() {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      link,
      payload,
    }: {
      link: HateoasLink;
      payload: AcceptInvitationByTokenPayload;
    }) => staffService.acceptInvitationByToken(api, link, payload),
    onSuccess: async () => {
      await invalidateMyInvitationsQueries(queryClient);
    },
  });
}
