import { useState } from "react";
import { Plus } from "lucide-react";
import { isApiError, type HateoasLink } from "@khinemyaezin/seller-api";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import {
  useAssignableAuthorities,
  useCreateRole,
  useMerchantRoles,
  useToggleRoleAuthority,
} from "@/features/staff/api";
import { groupAuthoritiesByModule } from "@/features/staff/lib/staff-helpers";
import type {
  CreateRolePayload,
  MerchantRoleItem,
  StaffRolesLifecycleEvent,
} from "@/features/staff/types";
import { CreateRoleDialog } from "./create-role-dialog";
import { StaffRoleCard } from "./staff-role-card";

export type StaffRolesViewProps = {
  merchantId: string;
  listRolesLink: HateoasLink;
  createRoleLink?: HateoasLink;
  listAuthoritiesLink?: HateoasLink;
  onLifecycleEvent?: (event: StaffRolesLifecycleEvent) => void;
};

export function StaffRolesView({
  merchantId,
  listRolesLink,
  createRoleLink,
  listAuthoritiesLink,
  onLifecycleEvent,
}: StaffRolesViewProps) {
  const [createOpen, setCreateOpen] = useState(false);

  const canCreate = Boolean(createRoleLink);
  const rolesQuery = useMerchantRoles(listRolesLink, merchantId);
  const authoritiesQuery = useAssignableAuthorities(listAuthoritiesLink, merchantId);
  const createRoleMutation = useCreateRole(createRoleLink, merchantId);
  const toggleAuthorityMutation = useToggleRoleAuthority(merchantId);

  const roles = rolesQuery.data ?? [];
  const authorities = authoritiesQuery.data ?? [];
  const authorityGroups = groupAuthoritiesByModule(authorities);

  const handleCreateRole = async (payload: CreateRolePayload) => {
    await createRoleMutation.mutateAsync(payload);
    onLifecycleEvent?.({ type: "roleCreated", roleName: payload.name });
  };

  const handleToggleAuthority = async (
    role: MerchantRoleItem,
    authorityCode: string,
    enabled: boolean,
  ) => {
    try {
      await toggleAuthorityMutation.mutateAsync({ role, authorityCode, enabled });
      onLifecycleEvent?.({ type: "authorityUpdated", roleName: role.name });
    } catch (error) {
      onLifecycleEvent?.({
        type: "authorityUpdateFailed",
        message: isApiError(error) ? error.detail || error.message : undefined,
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold">Store roles & permissions</h2>
          <p className="text-muted-foreground text-sm">
            Define custom roles scoped to this merchant. System owner role is read-only.
          </p>
        </div>
        {canCreate && authorities.length > 0 && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-2 size-4" />
            New role
          </Button>
        )}
      </div>

      <QueryState
        isLoading={rolesQuery.isLoading || authoritiesQuery.isLoading}
        isError={rolesQuery.isError || authoritiesQuery.isError}
        errorMessage="Failed to load store roles and permissions."
      >
        <div className="grid gap-4">
          {roles.map((role) => (
            <StaffRoleCard
              key={role.code}
              role={role}
              authorityGroups={authorityGroups}
              isMutating={toggleAuthorityMutation.isPending}
              onToggleAuthority={(targetRole, authorityCode, enabled) =>
                void handleToggleAuthority(targetRole, authorityCode, enabled)
              }
            />
          ))}
        </div>
      </QueryState>

      <CreateRoleDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        authorities={authorities}
        isSubmitting={createRoleMutation.isPending}
        onCreateRole={handleCreateRole}
      />
    </div>
  );
}
