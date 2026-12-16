import { Link } from "react-router";
import type { HateoasLink } from "@khinemyaezin/seller-api";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { Card, CardAction, CardHeader } from "@khinemyaezin/seller-ui/components/card";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import { useMerchantRoles } from "@/features/staff/api";
import { StaffRolesTable } from "./staff-roles-table";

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
  const canCreate = Boolean(createRoleLink);
  const rolesQuery = useMerchantRoles(listRolesLink, merchantId);
  const roles = rolesQuery.data ?? [];

  return (
    <Card>
      <CardHeader>
        {canCreate && (
          <CardAction>
            <Button asChild>
              <Link to="new">New role</Link>
            </Button>
          </CardAction>
        )}
      </CardHeader>

      <QueryState
        isLoading={rolesQuery.isLoading}
        isError={rolesQuery.isError}
        errorMessage="Failed to load store roles and permissions."
      >
        <StaffRolesTable roles={roles} />
      </QueryState>
    </Card>
  );
}
