import type { HalLinks, PageInfo } from "@khinemyaezin/seller-api";
import type { MemberStatus, RoleKind } from "./staff.model";

export type MerchantMemberItem = {
  memberId: string;
  merchantId: string;
  userId: string | null;
  email: string | null;
  role: string;
  status: MemberStatus;
  invitedBy: string | null;
  invitationExpiresAt: string | null;
  joinedAt: string | null;
  createdAt: string;
  updatedAt: string;
  version: number;
  _links?: HalLinks;
};

export type MerchantMembersCollection = {
  _embedded?: {
    merchantMemberResponseList?: MerchantMemberItem[];
    merchantMemberResponses?: MerchantMemberItem[];
  };
  _links?: HalLinks;
};

export type MerchantInvitationItem = {
  memberId: string;
  merchantId: string;
  merchantDisplayName: string;
  merchantType: string;
  userId: string | null;
  role: string;
  status: MemberStatus;
  invitedBy: string | null;
  invitationExpiresAt: string | null;
  createdAt: string;
  _links?: HalLinks;
};

export type MerchantInvitationsCollection = {
  _embedded?: {
    merchantInvitationResponseList?: MerchantInvitationItem[];
    merchantInvitationResponses?: MerchantInvitationItem[];
  };
  _links?: HalLinks;
};

export type MerchantRoleItem = {
  code: string;
  name: string;
  description: string | null;
  kind: RoleKind;
  active: boolean;
  assignable: boolean;
  authorities: string[];
  _links?: HalLinks;
};

export type MerchantRolesCollection = {
  _embedded?: {
    roleResponseList?: MerchantRoleItem[];
    roleResponses?: MerchantRoleItem[];
  };
  _links?: HalLinks;
  page?: PageInfo;
};

export type AuthorityOptionItem = {
  code: string;
  moduleKey: string;
  name: string;
  description: string | null;
};

export type AssignableAuthoritiesCollection = {
  _embedded?: {
    sellerAuthorityOptionResponseList?: AuthorityOptionItem[];
    sellerAuthorityOptionResponses?: AuthorityOptionItem[];
  };
  _links?: HalLinks;
};
