export type InviteMemberPayload = {
  email: string;
  role: string;
  expiresAt?: string;
};

export type UpdateMemberRolePayload = {
  role: string;
};

export type CreateRolePayload = {
  code: string;
  name: string;
  description?: string;
  authorityCodes: string[];
};
