import { useEffect } from "react";
import { Link } from "react-router";
import { ArrowLeftIcon } from "lucide-react";
import type { HateoasLink } from "@khinemyaezin/seller-api";
import { Alert, AlertDescription, AlertTitle } from "@khinemyaezin/seller-ui/components/alert";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { ButtonGroup } from "@khinemyaezin/seller-ui/components/button-group";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import { Header } from "@khinemyaezin/seller-ui/layout/header";
import { useAssignableAuthorities, useMerchantRoles } from "@/features/staff/api";
import type { StaffRolesLifecycleEvent } from "@/features/staff/types";
import { RoleEditForm } from "./role-edit-form";

export type RoleEditViewProps = {
  merchantId: string;
  roleCode: string;
  listRolesLink: HateoasLink;
  listAuthoritiesLink?: HateoasLink;
  onLifecycleEvent?: (event: StaffRolesLifecycleEvent) => void;
};

export function RoleEditView({
  merchantId,
  roleCode,
  listRolesLink,
  listAuthoritiesLink,
  onLifecycleEvent,
}: RoleEditViewProps) {
  const rolesQuery = useMerchantRoles(listRolesLink, merchantId);
  const authoritiesQuery = useAssignableAuthorities(listAuthoritiesLink, merchantId);

  const roles = rolesQuery.data ?? [];
  const authorities = authoritiesQuery.data ?? [];
  const role = roles.find((entry) => entry.code === roleCode) ?? null;

  useEffect(() => {
    if (role?.name) {
      onLifecycleEvent?.({ type: "titleResolved", title: role.name });
    }
  }, [role?.name, onLifecycleEvent]);

  return (
    <>
      <Header
        title={role?.name ?? "Edit role"}
        description={
          role?.description ??
          "Configure merchant-scoped permissions granted to staff assigned this role."
        }
      >
        <ButtonGroup>
          <Button type="button" variant="secondary" asChild>
            <Link to=".." className="flex items-center gap-2" aria-label="Back to permissions">
              <ArrowLeftIcon />
            </Link>
          </Button>
        </ButtonGroup>
      </Header>

      <QueryState
        isLoading={rolesQuery.isLoading || authoritiesQuery.isLoading}
        isError={rolesQuery.isError || authoritiesQuery.isError}
        errorMessage="Failed to load role permissions."
      >
        {!role ? (
          <Alert>
            <AlertTitle>Role not found</AlertTitle>
            <AlertDescription>
              The requested role could not be found for this merchant.
            </AlertDescription>
          </Alert>
        ) : (
          <RoleEditForm
            merchantId={merchantId}
            role={role}
            authorities={authorities}
            onLifecycleEvent={onLifecycleEvent}
          />
        )}
      </QueryState>
    </>
  );
}
