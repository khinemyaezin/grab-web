import { usePlatform, useSessionSnapshot, useShellBreadcrumb } from "@khinemyaezin/seller-ui";
import { Alert, AlertDescription, AlertTitle } from "@khinemyaezin/seller-ui/components/alert";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import { Header } from "@khinemyaezin/seller-ui/layout/header";
import { useMerchantLink, useRoot } from "@/features/merchant/api/use-root";
import { resolveMerchantTemplateLink } from "@/features/staff/lib/staff-helpers";
import type { StaffMembersLifecycleEvent } from "@/features/staff/types";
import { useCurrentMerchantId } from "@/features/staff/use-current-merchant-id";
import { StaffMembersView } from "./staff-members-view";

export default function StaffMembersPage() {
  const platform = usePlatform();
  const snapshot = useSessionSnapshot();
  const { isLoading, isError } = useRoot();
  const merchantId = useCurrentMerchantId();

  const listMembersLink = resolveMerchantTemplateLink(useMerchantLink("listMembers"), merchantId);
  const inviteMemberLink = resolveMerchantTemplateLink(useMerchantLink("inviteMember"), merchantId);
  const listRolesLink = resolveMerchantTemplateLink(useMerchantLink("listRoles"), merchantId);

  useShellBreadcrumb("Members");

  const merchantType = snapshot.status === "authenticated" ? snapshot.user.merchantType : null;
  const isThirdParty = merchantType === "THIRD_PARTY";

  const toast = (type: "success" | "error", message: string) =>
    platform?.events.emit("shell:toast:v1", { type, message, position: "top-center" });

  const handleEvent = (event: StaffMembersLifecycleEvent) => {
    switch (event.type) {
      case "invited":
        toast("success", `Invitation sent to ${event.email}`);
        break;
      case "roleUpdated":
        toast("success", `Updated role for ${event.memberLabel}`);
        break;
      case "roleUpdateFailed":
        toast("error", event.message ?? "Failed to update role");
        break;
      case "memberRemoved":
        toast("success", event.wasInvitation ? "Invitation cancelled" : "Staff member removed");
        break;
      case "removeFailed":
        toast("error", event.message ?? "Failed to remove member");
        break;
    }
  };

  return (
    <div className="container mx-auto max-w-4xl p-6">
      <Header
        title="Members"
        description="Invite team members and manage store role assignments."
      />

      <QueryState
        isLoading={isLoading}
        isError={isError}
        errorMessage="Failed to load merchant team capabilities."
      >
        {!merchantId || !isThirdParty || !listMembersLink ? (
          <Alert>
            <AlertTitle>Team members unavailable</AlertTitle>
            <AlertDescription>
              Team member management is available only for active 3P Business Merchant accounts with
              member access permissions.
            </AlertDescription>
          </Alert>
        ) : (
          <StaffMembersView
            merchantId={merchantId}
            listMembersLink={listMembersLink}
            inviteMemberLink={inviteMemberLink}
            listRolesLink={listRolesLink}
            onLifecycleEvent={handleEvent}
          />
        )}
      </QueryState>
    </div>
  );
}
