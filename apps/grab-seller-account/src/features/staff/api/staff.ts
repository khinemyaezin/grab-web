import type { HateoasLink } from "@khinemyaezin/seller-api";
import type { PlatformApiClient } from "@khinemyaezin/seller-contracts";
import type {
  AcceptInvitationByTokenRequest,
  AssignableAuthoritiesCollection,
  CreateRoleRequest,
  InviteMemberRequest,
  ListRolesRequest,
  MerchantInvitationsCollection,
  MerchantMemberItem,
  MerchantMembersCollection,
  MerchantRoleItem,
  MerchantRolesCollection,
  UpdateMemberRoleRequest,
  UpdateRoleRequest,
} from "@/features/staff/types";

export const staffService = {
  listMembers: (api: PlatformApiClient, link: HateoasLink) =>
    api.followLink<MerchantMembersCollection>(link, "GET"),

  inviteMember: (api: PlatformApiClient, link: HateoasLink, request: InviteMemberRequest) =>
    api.followLink<MerchantMemberItem>(link, "POST", request),

  updateMemberRole: (api: PlatformApiClient, link: HateoasLink, request: UpdateMemberRoleRequest) =>
    api.followLink<MerchantMemberItem>(link, "PATCH", request),

  removeMember: (api: PlatformApiClient, link: HateoasLink) => api.followLink<void>(link, "DELETE"),

  listRoles: (api: PlatformApiClient, link: HateoasLink, filter?: ListRolesRequest) => {
    if (!filter) {
      return api.followLink<MerchantRolesCollection>(link, "GET");
    }
    const params: Record<string, string> = {};
    const trimmedName = filter.name?.trim();
    if (trimmedName) {
      params.name = trimmedName;
    }
    if (filter.page !== undefined) {
      params.page = String(filter.page);
    }
    if (filter.size !== undefined) {
      params.size = String(filter.size);
    }
    return api.followLink<MerchantRolesCollection>(
      link,
      "GET",
      undefined,
      Object.keys(params).length > 0 ? params : undefined,
    );
  },

  listAssignableAuthorities: (api: PlatformApiClient, link: HateoasLink) =>
    api.followLink<AssignableAuthoritiesCollection>(link, "GET"),

  createRole: (api: PlatformApiClient, link: HateoasLink, request: CreateRoleRequest) =>
    api.followLink<MerchantRoleItem>(link, "POST", request),

  updateRole: (api: PlatformApiClient, link: HateoasLink, request: UpdateRoleRequest) =>
    api.followLink<MerchantRoleItem>(link, "PUT", request),

  removeRole: (api: PlatformApiClient, link: HateoasLink) => api.followLink<void>(link, "DELETE"),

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
