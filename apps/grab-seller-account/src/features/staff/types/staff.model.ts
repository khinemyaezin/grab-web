import type { AuthorityOptionItem } from "./staff.response";

export type MemberStatus = "INVITED" | "ACTIVE" | "REMOVED";

export type AuthorityGroup = {
  moduleKey: string;
  items: AuthorityOptionItem[];
};

export type StaffMembersLifecycleEvent =
  | { type: "invited"; email: string }
  | { type: "roleUpdated"; memberLabel: string }
  | { type: "roleUpdateFailed"; message?: string }
  | { type: "memberRemoved"; wasInvitation: boolean }
  | { type: "removeFailed"; message?: string };

export type StaffRolesLifecycleEvent =
  | { type: "titleResolved"; title: string }
  | { type: "roleCreated"; roleName: string }
  | { type: "roleCreateFailed"; message?: string }
  | { type: "authorityUpdated"; roleName: string }
  | { type: "authorityUpdateFailed"; message?: string };
