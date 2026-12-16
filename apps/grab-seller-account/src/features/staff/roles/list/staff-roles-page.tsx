import { useSessionSnapshot, useShellBreadcrumb } from "@khinemyaezin/seller-ui";
import { Alert, AlertDescription, AlertTitle } from "@khinemyaezin/seller-ui/components/alert";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import { Header } from "@khinemyaezin/seller-ui/layout/header";
import { useMerchantLink, useRoot } from "@/features/merchant/api/use-root";
import { resolveMerchantTemplateLink } from "@/features/staff/lib/staff-helpers";
import { useCurrentMerchantId } from "@/features/staff/use-current-merchant-id";
import { StaffRolesView } from "./staff-roles-view";

export default function StaffRolesPage() {
  const snapshot = useSessionSnapshot();
  const { isLoading, isError } = useRoot();
  const merchantId = useCurrentMerchantId();

  const listRolesLink = resolveMerchantTemplateLink(useMerchantLink("listRoles"), merchantId);
  const createRoleLink = resolveMerchantTemplateLink(useMerchantLink("createRole"), merchantId);

  useShellBreadcrumb("Permissions");

  const merchantType = snapshot.status === "authenticated" ? snapshot.user.merchantType : null;
  const isThirdParty = merchantType === "THIRD_PARTY";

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
          />
        )}
      </QueryState>
    </div>
  );
}
