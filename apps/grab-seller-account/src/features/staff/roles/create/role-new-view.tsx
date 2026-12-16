import type { HateoasLink } from "@khinemyaezin/seller-api";
import { Alert, AlertDescription, AlertTitle } from "@khinemyaezin/seller-ui/components/alert";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import { useAssignableAuthorities } from "@/features/staff/api";
import type { StaffRolesLifecycleEvent } from "@/features/staff/types";
import { RoleNewForm } from "./role-new-form";

export type RoleNewViewProps = {
  merchantId: string;
  createRoleLink: HateoasLink;
  listAuthoritiesLink: HateoasLink;
  onLifecycleEvent?: (event: StaffRolesLifecycleEvent) => void;
};

export function RoleNewView({
  merchantId,
  createRoleLink,
  listAuthoritiesLink,
  onLifecycleEvent,
}: RoleNewViewProps) {
  const authoritiesQuery = useAssignableAuthorities(listAuthoritiesLink, merchantId);
  const authorities = authoritiesQuery.data ?? [];

  return (
    <QueryState
      isLoading={authoritiesQuery.isLoading}
      isError={authoritiesQuery.isError}
      errorMessage="Failed to load assignable permissions."
    >
      {authorities.length === 0 ? (
        <Alert>
          <AlertTitle>No assignable permissions</AlertTitle>
          <AlertDescription>
            There are no merchant-scoped permissions available to assign to a new role.
          </AlertDescription>
        </Alert>
      ) : (
        <RoleNewForm
          merchantId={merchantId}
          createRoleLink={createRoleLink}
          authorities={authorities}
          onLifecycleEvent={onLifecycleEvent}
        />
      )}
    </QueryState>
  );
}
