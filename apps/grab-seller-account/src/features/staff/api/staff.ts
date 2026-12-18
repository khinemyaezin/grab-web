import type { HateoasLink } from "@khinemyaezin/seller-api";
import type { PlatformApiClient } from "@khinemyaezin/seller-contracts";
import type {
  AcceptInvitationByTokenRequest,
  AssignableAuthoritiesCollection,
  CreateRoleRequest,
  InviteMemberRequest,
  MerchantInvitationsCollection,
  MerchantMemberItem,
  MerchantMembersCollection,
  MerchantRoleItem,
  MerchantRolesCollection,
  UpdateMemberRoleRequest,
} from "@/features/staff/types";

export const staffService = {
  listMembers: (api: PlatformApiClient, link: HateoasLink) =>
    api.followLink<MerchantMembersCollection>(link, "GET"),

  inviteMember: (api: PlatformApiClient, link: HateoasLink, request: InviteMemberRequest) =>
    api.followLink<MerchantMemberItem>(link, "POST", request),

  updateMemberRole: (api: PlatformApiClient, link: HateoasLink, request: UpdateMemberRoleRequest) =>
    api.followLink<MerchantMemberItem>(link, "PATCH", request),

  removeMember: (api: PlatformApiClient, link: HateoasLink) => api.followLink<void>(link, "DELETE"),

  listRoles: (api: PlatformApiClient, link: HateoasLink) =>
    api.followLink<MerchantRolesCollection>(link, "GET"),

  listAssignableAuthorities: (api: PlatformApiClient, link: HateoasLink) =>
    api.followLink<AssignableAuthoritiesCollection>(link, "GET"),

  createRole: (api: PlatformApiClient, link: HateoasLink, request: CreateRoleRequest) =>
    api.followLink<MerchantRoleItem>(link, "POST", request),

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
    request: AcceptInvitationByTokenRequest,
  ) => api.followLink<MerchantMemberItem>(link, "POST", request),
};
