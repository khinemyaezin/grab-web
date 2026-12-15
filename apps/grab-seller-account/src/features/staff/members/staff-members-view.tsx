import { useState } from "react";
import { UserPlus } from "lucide-react";
import { isApiError } from "@khinemyaezin/seller-api";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { Card, CardHeader } from "@khinemyaezin/seller-ui/components/card";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import { usePlatform } from "@khinemyaezin/seller-ui";
import { useMerchantLink } from "@/features/merchant/api/use-root";
import {
  useInviteMember,
  useMerchantMembers,
  useMerchantRoles,
  useRemoveMember,
  useUpdateMemberRole,
} from "@/features/staff/api/use-staff";
import { filterMembers, getAssignableRoles } from "@/features/staff/lib/staff-helpers";
import type { MemberStatus, MerchantMemberItem } from "@/features/staff/types";
import { InviteStaffDialog } from "./invite-staff-dialog";
import { StaffMembersFilter } from "./staff-members-filter";
import { StaffMembersTable } from "./staff-members-table";

export type StaffMembersViewProps = {
  merchantId: string;
};

export function StaffMembersView({ merchantId }: StaffMembersViewProps) {
  const platform = usePlatform();
  const inviteLink = useMerchantLink("inviteMember");
  const canInvite = !!inviteLink;

  const [statusFilter, setStatusFilter] = useState<MemberStatus | "ALL">("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [reinviteEmail, setReinviteEmail] = useState<string>("");
  const [reinviteRole, setReinviteRole] = useState<string | undefined>(undefined);

  const membersQuery = useMerchantMembers(merchantId);
  const rolesQuery = useMerchantRoles(merchantId);
  const inviteMutation = useInviteMember(merchantId);
  const updateRoleMutation = useUpdateMemberRole(merchantId);
  const removeMutation = useRemoveMember(merchantId);

  const allMembers = membersQuery.data ?? [];
  const filteredMembers = filterMembers(allMembers, statusFilter, searchTerm);
  const assignableRoles = getAssignableRoles(rolesQuery.data ?? []);
  const isMutating =
    inviteMutation.isPending || updateRoleMutation.isPending || removeMutation.isPending;

  const toast = (type: "success" | "error", message: string) =>
    platform?.events.emit("shell:toast:v1", { type, message, position: "top-center" });

  const handleInvite = async (values: { email: string; role: string }) => {
    await inviteMutation.mutateAsync(values);
    toast("success", `Invitation sent to ${values.email}`);
  };

  const handleChangeRole = async (member: MerchantMemberItem, newRole: string) => {
    try {
      await updateRoleMutation.mutateAsync({ member, role: newRole });
      toast("success", `Updated role for ${member.email ?? member.userId}`);
    } catch (error) {
      toast("error", isApiError(error) ? error.detail || error.message : "Failed to update role");
    }
  };

  const handleRemoveMember = async (member: MerchantMemberItem) => {
    try {
      await removeMutation.mutateAsync(member);
      toast(
        "success",
        member.status === "INVITED" ? "Invitation cancelled" : "Staff member removed",
      );
    } catch (error) {
      toast("error", isApiError(error) ? error.detail || error.message : "Failed to remove member");
    }
  };

  const handleOpenNewInvite = () => {
    setReinviteEmail("");
    setReinviteRole(undefined);
    setInviteOpen(true);
  };

  const handleReinvite = (member: MerchantMemberItem) => {
    setReinviteEmail(member.email ?? "");
    setReinviteRole(member.role);
    setInviteOpen(true);
  };

  return (
    <>
      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex-1">
              <StaffMembersFilter
                status={statusFilter}
                onStatusChange={setStatusFilter}
                search={searchTerm}
                onSearchChange={setSearchTerm}
              />
            </div>
            {canInvite && (
              <Button onClick={handleOpenNewInvite}>
                <UserPlus className="mr-2 size-4" />
                Invite staff
              </Button>
            )}
          </div>
        </CardHeader>
        <QueryState
          isLoading={membersQuery.isLoading}
          isError={membersQuery.isError}
          errorMessage="Failed to load merchant team members."
        >
          <StaffMembersTable
            members={filteredMembers}
            allMembers={allMembers}
            roles={assignableRoles}
            canInvite={canInvite}
            isMutating={isMutating}
            onChangeRole={handleChangeRole}
            onRemoveMember={handleRemoveMember}
            onReinviteMember={handleReinvite}
          />
        </QueryState>
      </Card>

      <InviteStaffDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        roles={assignableRoles}
        initialEmail={reinviteEmail}
        initialRole={reinviteRole}
        isSubmitting={inviteMutation.isPending}
        onInvite={handleInvite}
      />
    </>
  );
}
