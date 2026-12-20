import { Link } from "react-router";
import { isApiError, type HateoasLink } from "@khinemyaezin/seller-api";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { Card, CardHeader } from "@khinemyaezin/seller-ui/components/card";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import { useMerchantRolesPage, useRemoveRole } from "@/features/staff/api";
import type { MerchantRoleItem, StaffRolesLifecycleEvent } from "@/features/staff/types";
import { StaffRolesFilter } from "./staff-roles-filter";
import { StaffRolesTable } from "./staff-roles-table";
import { useStaffRolesFilter } from "./use-staff-roles-filter";

export type StaffRolesViewProps = {
  merchantId: string;
  listRolesLink: HateoasLink;
  createRoleLink?: HateoasLink;
  onLifecycleEvent?: (event: StaffRolesLifecycleEvent) => void;
};

export function StaffRolesView({
  merchantId,
  listRolesLink,
  createRoleLink,
  onLifecycleEvent,
}: StaffRolesViewProps) {
  const { filter, updateCriteria, updatePage } = useStaffRolesFilter();
  const rolesQuery = useMerchantRolesPage(listRolesLink, merchantId, filter);
  const removeMutation = useRemoveRole(merchantId);
  const roles = rolesQuery.data?.roles ?? [];
  const page = rolesQuery.data?.page;

  const handleRemoveRole = async (removeRoleLink: HateoasLink, role: MerchantRoleItem) => {
    try {
      await removeMutation.mutateAsync({ link: removeRoleLink });
      onLifecycleEvent?.({ type: "roleRemoved", roleName: role.name });
    } catch (error) {
      onLifecycleEvent?.({
        type: "roleRemoveFailed",
        message: isApiError(error) ? error.detail || error.message : undefined,
      });
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="w-full sm:flex-1">
          <StaffRolesFilter onChange={updateCriteria} />
        </div>
        {createRoleLink && (
          <Button className="self-start sm:self-end" variant="outline" asChild>
            <Link to="new">New role</Link>
          </Button>
        )}
      </CardHeader>

      <QueryState
        isLoading={rolesQuery.isLoading}
        isError={rolesQuery.isError}
        errorMessage="Failed to load store roles and permissions."
      >
        <StaffRolesTable
          roles={roles}
          page={page}
          isMutating={removeMutation.isPending}
          onPageChange={updatePage}
          onRemoveRole={handleRemoveRole}
        />
      </QueryState>
    </Card>
  );
}
