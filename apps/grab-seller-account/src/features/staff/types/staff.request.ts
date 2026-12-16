export type InviteMemberPayload = {
  email: string;
  role: string;
  expiresAt?: string;
};

export type AcceptInvitationByTokenPayload = {
  invitationId?: string;
  acceptanceToken?: string;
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
