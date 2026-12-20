import { usePlatform, useShellBreadcrumb } from "@khinemyaezin/seller-ui";
import { Alert, AlertDescription, AlertTitle } from "@khinemyaezin/seller-ui/components/alert";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import { Header } from "@khinemyaezin/seller-ui/layout/header";
import { useMerchantAggregate } from "@/features/merchant/api/use-root";
import { useCreateMerchantRoleLink } from "@/features/staff/api";
import type { StaffRolesLifecycleEvent } from "@/features/staff/types";
import { useCurrentMerchantId } from "@/features/staff/use-current-merchant-id";
import { StaffRolesView } from "./staff-roles-view";

export default function StaffRolesPage() {
  const platform = usePlatform();
  const merchantId = useCurrentMerchantId();
  const { isLoading, isError, links } = useMerchantAggregate(merchantId);

  const listRolesLink = links?.listRoles;
  const createRoleLink = useCreateMerchantRoleLink(listRolesLink, merchantId).data;

  useShellBreadcrumb("Permissions");

  const handleEvent = (event: StaffRolesLifecycleEvent) => {
    switch (event.type) {
      case "roleRemoved":
        platform?.events.emit("shell:toast:v1", {
          type: "success",
          message: `Removed role ${event.roleName}`,
          position: "top-center",
        });
        break;
      case "roleRemoveFailed":
        platform?.events.emit("shell:toast:v1", {
          type: "error",
          message: event.message ?? "Failed to remove role",
          position: "top-center",
        });
        break;
    }
  };

  const canOpen = Boolean(merchantId && listRolesLink);

  return (
    <div className="container mx-auto max-w-4xl p-6">
      <Header
        title="Permissions"
        description="Define custom store roles and configure merchant-scoped permissions."
      />

      <QueryState
        isLoading={isLoading}
        isError={isError}
        errorMessage="Failed to load merchant role capabilities."
      >
        {!canOpen ? (
          <Alert>
            <AlertTitle>Permissions unavailable</AlertTitle>
            <AlertDescription>
              Role and permission management is available only for active 3P Business Merchant
              accounts with role access permissions.
            </AlertDescription>
          </Alert>
        ) : (
          <StaffRolesView
            merchantId={merchantId!}
            listRolesLink={listRolesLink!}
            createRoleLink={createRoleLink}
            onLifecycleEvent={handleEvent}
          />
        )}
      </QueryState>
    </div>
  );
}
