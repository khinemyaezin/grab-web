export const MEMBER_STATUS = {
  INVITED: "INVITED",
  ACTIVE: "ACTIVE",
  REMOVED: "REMOVED",
} as const;

export type MemberStatus = (typeof MEMBER_STATUS)[keyof typeof MEMBER_STATUS];

export const ROLE_KIND = {
  SYSTEM: "SYSTEM",
  CUSTOM: "CUSTOM",
} as const;

export type RoleKind = (typeof ROLE_KIND)[keyof typeof ROLE_KIND];

export type StaffMembersLifecycleEvent =
  | { type: "invited"; email: string }
  | { type: "roleUpdated"; memberLabel: string }
  | { type: "roleUpdateFailed"; message?: string }
  | { type: "memberRemoved"; wasInvitation: boolean }
  | { type: "removeFailed"; message?: string };

export type StaffRolesLifecycleEvent =
  | { type: "titleResolved"; title: string }
  | { type: "roleCreated"; roleCode: string; roleName: string }
  | { type: "roleCreateFailed"; message?: string }
  | { type: "roleUpdated"; roleName: string }
  | { type: "roleUpdateFailed"; message?: string }
  | { type: "roleRemoved"; roleName: string }
  | { type: "roleRemoveFailed"; message?: string };

export type InvitationsLifecycleEvent =
  | { type: "invitationAccepted"; merchantDisplayName?: string }
  | { type: "invitationAcceptFailed"; message?: string };
