import { useCallback, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { usePlatform, useShellBreadcrumb } from "@khinemyaezin/seller-ui";
import { Alert, AlertDescription, AlertTitle } from "@khinemyaezin/seller-ui/components/alert";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import { useMerchantAggregate } from "@/features/merchant/api/use-root";
import { useAssignableAuthoritiesLink } from "@/features/staff/api";
import type { StaffRolesLifecycleEvent } from "@/features/staff/types";
import { useCurrentMerchantId } from "@/features/staff/use-current-merchant-id";
import { RoleEditView } from "./role-edit-view";

export default function RoleEditPage() {
  const { roleCode } = useParams<{ roleCode: string }>();
  const navigate = useNavigate();
  const platform = usePlatform();
  const merchantId = useCurrentMerchantId();
  const { isLoading, isError, links } = useMerchantAggregate(merchantId);
  const [title, setTitle] = useState("Role permissions");

  const listRolesLink = links?.listRoles;
  const listAuthoritiesLink = useAssignableAuthoritiesLink(listRolesLink, merchantId).data;

  useShellBreadcrumb(title);

  const handleEvent = useCallback(
    (event: StaffRolesLifecycleEvent) => {
      switch (event.type) {
        case "titleResolved":
          setTitle(event.title);
          break;
        case "roleUpdated":
          platform?.events.emit("shell:toast:v1", {
            type: "success",
            message: `Updated role ${event.roleName}`,
            position: "top-center",
          });
          break;
        case "roleUpdateFailed":
          platform?.events.emit("shell:toast:v1", {
            type: "error",
            message: event.message ?? "Failed to update role",
            position: "top-center",
          });
          break;
        case "roleRemoved":
          platform?.events.emit("shell:toast:v1", {
            type: "success",
            message: `Removed role ${event.roleName}`,
            position: "top-center",
          });
          navigate("..");
          break;
        case "roleRemoveFailed":
          platform?.events.emit("shell:toast:v1", {
            type: "error",
            message: event.message ?? "Failed to remove role",
            position: "top-center",
          });
          break;
      }
    },
    [navigate, platform?.events],
  );

  const canOpen = Boolean(roleCode && merchantId && listRolesLink);

  return (
    <div className="container mx-auto max-w-3xl p-6">
      <QueryState
        isLoading={isLoading}
        isError={isError}
        errorMessage="Failed to load merchant role capabilities."
      >
        {!canOpen ? (
          <Alert>
            <AlertTitle>Role unavailable</AlertTitle>
            <AlertDescription>
              Role permission details are available only for active 3P Business Merchant accounts
              with role access permissions.
            </AlertDescription>
          </Alert>
        ) : (
          <RoleEditView
            merchantId={merchantId!}
            roleCode={roleCode!}
            listRolesLink={listRolesLink!}
            listAuthoritiesLink={listAuthoritiesLink}
            onLifecycleEvent={handleEvent}
          />
        )}
      </QueryState>
    </div>
  );
}
