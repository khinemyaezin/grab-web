import { useMerchantLink } from "@/features/merchant/api/use-root";
import type {
  AssignableAuthoritiesCollection,
  AuthorityOptionItem,
  CreateRolePayload,
  InviteMemberPayload,
  MerchantInvitationItem,
  MerchantInvitationsCollection,
  MerchantMemberItem,
  MerchantMembersCollection,
  MerchantRoleItem,
  MerchantRolesCollection,
} from "@/features/staff/types";
import {
  resolveLink,
  resolveUrlTemplate,
  SellerApiLinks,
  type HateoasLink,
} from "@khinemyaezin/seller-api";
import { useApi, usePlatform, useSessionSnapshot } from "@khinemyaezin/seller-ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export function useCurrentMerchantId(): string | undefined {
  const snapshot = useSessionSnapshot();
  if (snapshot.status !== "authenticated") {
    return undefined;
  }
  const scope = snapshot.user.currentAccessContext;
  if (!scope || scope.scopeKey !== "merchant.account" || scope.scopeId === "*") {
    return undefined;
  }
  return scope.scopeId;
}

function useMerchantTemplateLink(
  rel: "listMembers" | "inviteMember" | "listRoles" | "createRole" | "listAssignableAuthorities",
  merchantId?: string,
): HateoasLink | undefined {
  const link = useMerchantLink(rel);
  if (!link || !merchantId) {
    return undefined;
  }
  return resolveUrlTemplate({ merchantId }, link);
}

export function useMerchantMembers(merchantId?: string) {
  const api = useApi();
  const listLink = useMerchantTemplateLink("listMembers", merchantId);

  return useQuery<MerchantMemberItem[]>({
    queryKey: ["merchant-members", merchantId, listLink?.href],
    queryFn: async () => {
      const response = await api.followLink<MerchantMembersCollection>(listLink!, "GET");
      return (
        response?._embedded?.merchantMemberResponseList ??
        response?._embedded?.merchantMemberResponses ??
        []
      );
    },
    enabled: !!listLink && !!merchantId,
  });
}

export function useInviteMember(merchantId?: string) {
  const api = useApi();
  const queryClient = useQueryClient();
  const inviteLink = useMerchantTemplateLink("inviteMember", merchantId);

  return useMutation({
    mutationFn: async (payload: InviteMemberPayload) => {
      if (!inviteLink) {
        throw new Error("Missing invite-merchant-member link");
      }
      return api.followLink<MerchantMemberItem>(inviteLink, "POST", payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["merchant-members", merchantId] });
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
      return api.followLink<MerchantMemberItem>(updateLink, "PATCH", { role });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["merchant-members", merchantId] });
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
      await api.followLink<void>(removeLink, "DELETE");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["merchant-members", merchantId] });
    },
  });
}

export function useMerchantRoles(merchantId?: string) {
  const api = useApi();
  const listRolesLink = useMerchantTemplateLink("listRoles", merchantId);

  return useQuery<MerchantRoleItem[]>({
    queryKey: ["merchant-roles", merchantId, listRolesLink?.href],
    queryFn: async () => {
      const response = await api.followLink<MerchantRolesCollection>(listRolesLink!, "GET");
      return response?._embedded?.roleResponseList ?? response?._embedded?.roleResponses ?? [];
    },
    enabled: !!listRolesLink && !!merchantId,
  });
}

export function useAssignableAuthorities(merchantId?: string) {
  const api = useApi();
  const link = useMerchantTemplateLink("listAssignableAuthorities", merchantId);

  return useQuery<AuthorityOptionItem[]>({
    queryKey: ["merchant-assignable-authorities", merchantId, link?.href],
    queryFn: async () => {
      const response = await api.followLink<AssignableAuthoritiesCollection>(link!, "GET");
      return (
        response?._embedded?.sellerAuthorityOptionResponseList ??
        response?._embedded?.sellerAuthorityOptionResponses ??
        []
      );
    },
    enabled: !!link && !!merchantId,
  });
}

export function useCreateRole(merchantId?: string) {
  const api = useApi();
  const queryClient = useQueryClient();
  const createLink = useMerchantTemplateLink("createRole", merchantId);

  return useMutation({
    mutationFn: async (payload: CreateRolePayload) => {
      if (!createLink) {
        throw new Error("Missing create-merchant-role link");
      }
      return api.followLink<MerchantRoleItem>(createLink, "POST", payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["merchant-roles", merchantId] });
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
      await api.followLink<void>(targetLink, enabled ? "POST" : "DELETE");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["merchant-roles", merchantId] });
    },
  });
}

export function useMyPendingInvitations() {
  const api = useApi();
  const link = useMerchantLink("listMyInvitations");

  return useQuery<MerchantInvitationItem[]>({
    queryKey: ["my-merchant-invitations", link?.href],
    queryFn: async () => {
      const response = await api.followLink<MerchantInvitationsCollection>(link!, "GET");
      return (
        response?._embedded?.merchantInvitationResponseList ??
        response?._embedded?.merchantInvitationResponses ??
        []
      );
    },
    enabled: !!link,
  });
}

export function useAcceptInvitation() {
  const api = useApi();
  const platform = usePlatform();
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
      return api.followLink(acceptLink, "POST");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["my-merchant-invitations"] });
      await platform?.session.refresh();
    },
  });
}
