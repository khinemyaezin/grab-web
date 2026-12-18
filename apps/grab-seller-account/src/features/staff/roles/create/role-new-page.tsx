import { Link, useNavigate } from "react-router";
import { ArrowLeftIcon } from "lucide-react";
import { usePlatform, useShellBreadcrumb } from "@khinemyaezin/seller-ui";
import { Alert, AlertDescription, AlertTitle } from "@khinemyaezin/seller-ui/components/alert";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { ButtonGroup } from "@khinemyaezin/seller-ui/components/button-group";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import { Header } from "@khinemyaezin/seller-ui/layout/header";
import { useMerchantAggregate } from "@/features/merchant/api/use-root";
import {
  useAssignableAuthorities,
  useAssignableAuthoritiesLink,
  useCreateMerchantRoleLink,
} from "@/features/staff/api";
import type { StaffRolesLifecycleEvent } from "@/features/staff/types";
import { useCurrentMerchantId } from "@/features/staff/use-current-merchant-id";
import { RoleNewForm } from "./role-new-form";

export default function RoleNewPage() {
  const navigate = useNavigate();
  const platform = usePlatform();
  const merchantId = useCurrentMerchantId();
  const aggregate = useMerchantAggregate(merchantId);

  const listRolesLink = aggregate.links?.listRoles;
  const createRoleQuery = useCreateMerchantRoleLink(listRolesLink, merchantId);
  const authoritiesLinkQuery = useAssignableAuthoritiesLink(listRolesLink, merchantId);
  const createRoleLink = createRoleQuery.data;
  const listAuthoritiesLink = authoritiesLinkQuery.data;
  const authoritiesQuery = useAssignableAuthorities(listAuthoritiesLink, merchantId);
  const authorities = authoritiesQuery.data ?? [];

  const isLoading =
    aggregate.isLoading ||
    (Boolean(listRolesLink) && (createRoleQuery.isLoading || authoritiesLinkQuery.isLoading)) ||
    (Boolean(listAuthoritiesLink) && authoritiesQuery.isLoading);
  const isError =
    aggregate.isError ||
    createRoleQuery.isError ||
    authoritiesLinkQuery.isError ||
    authoritiesQuery.isError;

  useShellBreadcrumb("Create role");

  const toast = (type: "success" | "error", message: string) =>
    platform?.events.emit("shell:toast:v1", { type, message, position: "top-center" });

  const handleEvent = (event: StaffRolesLifecycleEvent) => {
    switch (event.type) {
      case "roleCreated":
        toast("success", `Created role ${event.roleName}`);
        navigate("..");
        break;
      case "roleCreateFailed":
        toast("error", event.message ?? "Unable to create custom role.");
        break;
    }
  };

  const canCreate = Boolean(merchantId && createRoleLink && listAuthoritiesLink);

  return (
    <div className="container mx-auto max-w-3xl p-6">
      <Header
        title="Create custom role"
        description="Choose merchant-scoped permissions to grant to staff assigned this role."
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
        isLoading={isLoading}
        isError={isError}
        errorMessage="Failed to load merchant role capabilities."
      >
        {!canCreate ? (
          <Alert>
            <AlertTitle>Role creation unavailable</AlertTitle>
            <AlertDescription>
              Custom role creation is available only for active 3P Business Merchant accounts with
              role write permissions.
            </AlertDescription>
          </Alert>
        ) : authorities.length === 0 ? (
          <Alert>
            <AlertTitle>No assignable permissions</AlertTitle>
            <AlertDescription>
              There are no merchant-scoped permissions available to assign to a new role.
            </AlertDescription>
          </Alert>
        ) : (
          <RoleNewForm
            merchantId={merchantId!}
            createRoleLink={createRoleLink!}
            authorities={authorities}
            onLifecycleEvent={handleEvent}
          />
        )}
      </QueryState>
    </div>
  );
}
