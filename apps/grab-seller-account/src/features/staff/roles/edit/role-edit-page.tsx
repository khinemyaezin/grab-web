import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { usePlatform, useSessionSnapshot, useShellBreadcrumb } from "@khinemyaezin/seller-ui";
import { Alert, AlertDescription, AlertTitle } from "@khinemyaezin/seller-ui/components/alert";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import { useMerchantLink, useRoot } from "@/features/merchant/api/use-root";
import { resolveMerchantTemplateLink } from "@/features/staff/lib/staff-helpers";
import type { StaffRolesLifecycleEvent } from "@/features/staff/types";
import { useCurrentMerchantId } from "@/features/staff/use-current-merchant-id";
import { RoleEditView } from "./role-edit-view";

export default function RoleEditPage() {
  const { roleCode } = useParams<{ roleCode: string }>();
  const navigate = useNavigate();
  const platform = usePlatform();
  const snapshot = useSessionSnapshot();
  const { isLoading, isError } = useRoot();
  const merchantId = useCurrentMerchantId();
  const [title, setTitle] = useState("Role permissions");

  const listRolesLink = resolveMerchantTemplateLink(useMerchantLink("listRoles"), merchantId);
  const listAuthoritiesLink = resolveMerchantTemplateLink(
    useMerchantLink("listAssignableAuthorities"),
    merchantId,
  );

  useShellBreadcrumb(title);

  useEffect(() => {
    if (!platform?.events) return;
    const unsubs = [
      platform.events.subscribe("form:discard:v1", () => {
        navigate("..");
      }),
    ];
    return () => unsubs.forEach((unsub) => unsub());
  }, [navigate, platform?.events]);

  const merchantType = snapshot.status === "authenticated" ? snapshot.user.merchantType : null;
  const isThirdParty = merchantType === "THIRD_PARTY";

  const handleEvent = useCallback(
    (event: StaffRolesLifecycleEvent) => {
      switch (event.type) {
        case "titleResolved":
          setTitle(event.title);
          break;
        case "authorityUpdated":
          platform?.events.emit("shell:toast:v1", {
            type: "success",
            message: `Updated permissions for ${event.roleName}`,
            position: "top-center",
          });
          break;
        case "authorityUpdateFailed":
          platform?.events.emit("shell:toast:v1", {
            type: "error",
            message: event.message ?? "Failed to update permissions",
            position: "top-center",
          });
          break;
      }
    },
    [platform?.events],
  );

  const canOpen = Boolean(roleCode && merchantId && isThirdParty && listRolesLink);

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
