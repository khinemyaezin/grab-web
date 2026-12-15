import { useSessionSnapshot, useShellBreadcrumb } from "@khinemyaezin/seller-ui";
import { Header } from "@khinemyaezin/seller-ui/layout/header";
import { Alert, AlertDescription, AlertTitle } from "@khinemyaezin/seller-ui/components/alert";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@khinemyaezin/seller-ui/components/tabs";
import { useMerchantLink, useRoot } from "@/features/merchant/api/use-root";
import { useCurrentMerchantId } from "./api/use-staff";
import { StaffMembersView } from "./members/staff-members-view";
import { StaffRolesView } from "./roles/staff-roles-view";

export default function StaffManagementPage() {
  const snapshot = useSessionSnapshot();
  const { isLoading, isError } = useRoot();
  const merchantId = useCurrentMerchantId();
  const listMembersLink = useMerchantLink("listMembers");
  const listRolesLink = useMerchantLink("listRoles");

  useShellBreadcrumb("Team & Staff");

  const merchantType = snapshot.status === "authenticated" ? snapshot.user.merchantType : null;
  const isThirdParty = merchantType === "THIRD_PARTY";

  return (
    <div className="container mx-auto max-w-4xl space-y-6 p-6">
      <Header
        title="Team & Staff"
        description="Manage store staff invitations, role assignments, and custom merchant permissions."
      />

      <QueryState
        isLoading={isLoading}
        isError={isError}
        errorMessage="Failed to load merchant team capabilities."
      >
        {!merchantId || !isThirdParty ? (
          <Alert>
            <AlertTitle>Staff management unavailable</AlertTitle>
            <AlertDescription>
              Team and role management is available only for active 3P Business Merchant accounts.
            </AlertDescription>
          </Alert>
        ) : (
          <Tabs defaultValue={listMembersLink ? "members" : "roles"} className="space-y-4">
            <TabsList>
              {listMembersLink && <TabsTrigger value="members">Team members</TabsTrigger>}
              {listRolesLink && <TabsTrigger value="roles">Store roles</TabsTrigger>}
            </TabsList>
            {listMembersLink && (
              <TabsContent value="members">
                <StaffMembersView merchantId={merchantId} />
              </TabsContent>
            )}
            {listRolesLink && (
              <TabsContent value="roles">
                <StaffRolesView merchantId={merchantId} />
              </TabsContent>
            )}
          </Tabs>
        )}
      </QueryState>
    </div>
  );
}
