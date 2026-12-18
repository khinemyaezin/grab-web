export type InviteStaffFormValues = {
  email: string;
  role: string;
};

export type UpdateMemberRoleFormValues = {
  role: string;
};

export type CreateRoleFormValues = {
  name: string;
  code: string;
  description?: string;
  authorityCodes: string[];
};

export type EditRoleFormValues = {
  authorityCodes: string[];
};

export type StaffRolesFilterForm = {
  name?: string;
};
