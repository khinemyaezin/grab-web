export type InviteMemberRequest = {
  email: string;
  role: string;
  expiresAt?: string;
};

export type AcceptInvitationByTokenRequest = {
  invitationId?: string;
  acceptanceToken?: string;
};

export type UpdateMemberRoleRequest = {
  role: string;
};

export type CreateRoleRequest = {
  code: string;
  name: string;
  description?: string;
  authorityCodes: string[];
};

export type UpdateRoleRequest = {
  name: string;
  description?: string | null;
  active: boolean;
  authorityCodes: string[];
};

export type ListRolesRequest = {
  name?: string;
  page?: number;
  size?: number;
};
