export type InviteStaffFormValues = {
  email: string;
  role: string;
};

export type CreateRoleFormValues = {
  name: string;
  code: string;
  description?: string;
  authorityCodes: string[];
};
