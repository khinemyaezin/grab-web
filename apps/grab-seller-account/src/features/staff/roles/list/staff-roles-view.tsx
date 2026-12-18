import { Link } from "react-router";
import type { HateoasLink } from "@khinemyaezin/seller-api";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { Card, CardHeader } from "@khinemyaezin/seller-ui/components/card";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import { useMerchantRolesPage } from "@/features/staff/api";
import { StaffRolesFilter } from "./staff-roles-filter";
import { StaffRolesTable } from "./staff-roles-table";
import { useStaffRolesFilter } from "./use-staff-roles-filter";

export type StaffRolesViewProps = {
  merchantId: string;
  listRolesLink: HateoasLink;
  createRoleLink?: HateoasLink;
};

export function StaffRolesView({
  merchantId,
  listRolesLink,
  createRoleLink,
}: StaffRolesViewProps) {
  const { filter, updateCriteria, updatePage } = useStaffRolesFilter();
  const rolesQuery = useMerchantRolesPage(listRolesLink, merchantId, filter);
  const roles = rolesQuery.data?.roles ?? [];
  const page = rolesQuery.data?.page;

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
        <StaffRolesTable roles={roles} page={page} onPageChange={updatePage} />
      </QueryState>
    </Card>
  );
}
