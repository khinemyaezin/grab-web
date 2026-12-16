import { usePlatform, useSessionSnapshot, useShellBreadcrumb } from "@khinemyaezin/seller-ui";
import { Alert, AlertDescription, AlertTitle } from "@khinemyaezin/seller-ui/components/alert";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import { Header } from "@khinemyaezin/seller-ui/layout/header";
import { useMerchantLink, useRoot } from "@/features/merchant/api/use-root";
import { resolveMerchantTemplateLink } from "@/features/staff/lib/staff-helpers";
import type { StaffRolesLifecycleEvent } from "@/features/staff/types";
import { useCurrentMerchantId } from "@/features/staff/use-current-merchant-id";
import { StaffRolesView } from "./staff-roles-view";

export default function StaffRolesPage() {
  const platform = usePlatform();
  const snapshot = useSessionSnapshot();
  const { isLoading, isError } = useRoot();
  const merchantId = useCurrentMerchantId();

  const listRolesLink = resolveMerchantTemplateLink(useMerchantLink("listRoles"), merchantId);
  const createRoleLink = resolveMerchantTemplateLink(useMerchantLink("createRole"), merchantId);
  const listAuthoritiesLink = resolveMerchantTemplateLink(
    useMerchantLink("listAssignableAuthorities"),
    merchantId,
  );

  useShellBreadcrumb("Permissions");

  const merchantType = snapshot.status === "authenticated" ? snapshot.user.merchantType : null;
  const isThirdParty = merchantType === "THIRD_PARTY";

  const toast = (type: "success" | "error", message: string) =>
    platform?.events.emit("shell:toast:v1", { type, message, position: "top-center" });

  const handleEvent = (event: StaffRolesLifecycleEvent) => {
    switch (event.type) {
      case "roleCreated":
        toast("success", `Created role ${event.roleName}`);
        break;
      case "authorityUpdated":
        toast("success", `Updated permissions for ${event.roleName}`);
        break;
      case "authorityUpdateFailed":
        toast("error", event.message ?? "Failed to update permission");
        break;
    }
  };

  return (
    <div className="container mx-auto max-w-4xl space-y-6 p-6">
      <Header
        title="Permissions"
        description="Define custom store roles and configure merchant-scoped permissions."
      />

      <QueryState
        isLoading={isLoading}
        isError={isError}
        errorMessage="Failed to load merchant role capabilities."
      >
        {!merchantId || !isThirdParty || !listRolesLink ? (
          <Alert>
            <AlertTitle>Permissions unavailable</AlertTitle>
            <AlertDescription>
              Role and permission management is available only for active 3P Business Merchant
              accounts with role access permissions.
            </AlertDescription>
          </Alert>
        ) : (
          <StaffRolesView
            merchantId={merchantId}
            listRolesLink={listRolesLink}
            createRoleLink={createRoleLink}
            listAuthoritiesLink={listAuthoritiesLink}
            onLifecycleEvent={handleEvent}
          />
        )}
      </QueryState>
    </div>
  );
}
