import { useEffect } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowLeftIcon } from "lucide-react";
import { usePlatform, useSessionSnapshot, useShellBreadcrumb } from "@khinemyaezin/seller-ui";
import { Alert, AlertDescription, AlertTitle } from "@khinemyaezin/seller-ui/components/alert";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { ButtonGroup } from "@khinemyaezin/seller-ui/components/button-group";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import { Header } from "@khinemyaezin/seller-ui/layout/header";
import { useMerchantLink, useRoot } from "@/features/merchant/api/use-root";
import { resolveMerchantTemplateLink } from "@/features/staff/lib/staff-helpers";
import type { StaffRolesLifecycleEvent } from "@/features/staff/types";
import { useCurrentMerchantId } from "@/features/staff/use-current-merchant-id";
import { RoleNewView } from "./role-new-view";

export default function RoleNewPage() {
  const navigate = useNavigate();
  const platform = usePlatform();
  const snapshot = useSessionSnapshot();
  const { isLoading, isError } = useRoot();
  const merchantId = useCurrentMerchantId();

  const createRoleLink = resolveMerchantTemplateLink(useMerchantLink("createRole"), merchantId);
  const listAuthoritiesLink = resolveMerchantTemplateLink(
    useMerchantLink("listAssignableAuthorities"),
    merchantId,
  );

  useShellBreadcrumb("Create role");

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

  const canCreate = Boolean(merchantId && isThirdParty && createRoleLink && listAuthoritiesLink);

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
        ) : (
          <RoleNewView
            merchantId={merchantId!}
            createRoleLink={createRoleLink!}
            listAuthoritiesLink={listAuthoritiesLink!}
            onLifecycleEvent={handleEvent}
          />
        )}
      </QueryState>
    </div>
  );
}
