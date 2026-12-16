import type { HateoasLink } from "@khinemyaezin/seller-api";
import type { PlatformApiClient } from "@khinemyaezin/seller-contracts";
import type {
  AcceptInvitationByTokenPayload,
  AssignableAuthoritiesCollection,
  CreateRolePayload,
  InviteMemberPayload,
  MerchantInvitationsCollection,
  MerchantMemberItem,
  MerchantMembersCollection,
  MerchantRoleItem,
  MerchantRolesCollection,
  UpdateMemberRolePayload,
} from "@/features/staff/types";

export const staffService = {
  listMembers: (api: PlatformApiClient, link: HateoasLink) =>
    api.followLink<MerchantMembersCollection>(link, "GET"),

  inviteMember: (api: PlatformApiClient, link: HateoasLink, payload: InviteMemberPayload) =>
    api.followLink<MerchantMemberItem>(link, "POST", payload),

  updateMemberRole: (
    api: PlatformApiClient,
    link: HateoasLink,
    payload: UpdateMemberRolePayload,
  ) => api.followLink<MerchantMemberItem>(link, "PATCH", payload),

  removeMember: (api: PlatformApiClient, link: HateoasLink) => api.followLink<void>(link, "DELETE"),

  listRoles: (api: PlatformApiClient, link: HateoasLink) =>
    api.followLink<MerchantRolesCollection>(link, "GET"),

  listAssignableAuthorities: (api: PlatformApiClient, link: HateoasLink) =>
    api.followLink<AssignableAuthoritiesCollection>(link, "GET"),

  createRole: (api: PlatformApiClient, link: HateoasLink, payload: CreateRolePayload) =>
    api.followLink<MerchantRoleItem>(link, "POST", payload),

  grantRoleAuthority: (api: PlatformApiClient, link: HateoasLink) =>
    api.followLink<void>(link, "POST"),

  revokeRoleAuthority: (api: PlatformApiClient, link: HateoasLink) =>
    api.followLink<void>(link, "DELETE"),

  listMyInvitations: (api: PlatformApiClient, link: HateoasLink) =>
    api.followLink<MerchantInvitationsCollection>(link, "GET"),

  acceptInvitation: (api: PlatformApiClient, link: HateoasLink) =>
    api.followLink<void>(link, "POST"),

  acceptInvitationByToken: (
    api: PlatformApiClient,
    link: HateoasLink,
    payload: AcceptInvitationByTokenPayload,
  ) => api.followLink<MerchantMemberItem>(link, "POST", payload),
};
