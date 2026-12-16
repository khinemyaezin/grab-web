import { useState } from "react";
import { UserPlus } from "lucide-react";
import { isApiError, type HateoasLink } from "@khinemyaezin/seller-api";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { Card, CardHeader } from "@khinemyaezin/seller-ui/components/card";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import {
  useInviteMember,
  useMerchantMembers,
  useMerchantRoles,
  useRemoveMember,
  useUpdateMemberRole,
} from "@/features/staff/api";
import { filterMembers, getAssignableRoles } from "@/features/staff/lib/staff-helpers";
import type {
  InviteStaffFormValues,
  MemberStatus,
  MerchantMemberItem,
  StaffMembersLifecycleEvent,
} from "@/features/staff/types";
import { InviteStaffDialog } from "./invite-staff-dialog";
import { StaffMembersFilter } from "./staff-members-filter";
import { StaffMembersTable } from "./staff-members-table";

export type StaffMembersViewProps = {
  merchantId: string;
  listMembersLink: HateoasLink;
  inviteMemberLink?: HateoasLink;
  listRolesLink?: HateoasLink;
  onLifecycleEvent?: (event: StaffMembersLifecycleEvent) => void;
};

export function StaffMembersView({
  merchantId,
  listMembersLink,
  inviteMemberLink,
  listRolesLink,
  onLifecycleEvent,
}: StaffMembersViewProps) {
  const canInvite = Boolean(inviteMemberLink);

  const [statusFilter, setStatusFilter] = useState<MemberStatus | "ALL">("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [reinviteEmail, setReinviteEmail] = useState<string>("");
  const [reinviteRole, setReinviteRole] = useState<string | undefined>(undefined);

  const membersQuery = useMerchantMembers(listMembersLink, merchantId);
  const rolesQuery = useMerchantRoles(listRolesLink, merchantId);
  const inviteMutation = useInviteMember(inviteMemberLink, merchantId);
  const updateRoleMutation = useUpdateMemberRole(merchantId);
  const removeMutation = useRemoveMember(merchantId);

  const allMembers = membersQuery.data ?? [];
  const filteredMembers = filterMembers(allMembers, statusFilter, searchTerm);
  const assignableRoles = getAssignableRoles(rolesQuery.data ?? []);
  const isMutating =
    inviteMutation.isPending || updateRoleMutation.isPending || removeMutation.isPending;

  const handleInvite = async (values: InviteStaffFormValues) => {
    await inviteMutation.mutateAsync(values);
    onLifecycleEvent?.({ type: "invited", email: values.email });
  };

  const handleChangeRole = async (member: MerchantMemberItem, newRole: string) => {
    try {
      await updateRoleMutation.mutateAsync({ member, role: newRole });
      onLifecycleEvent?.({
        type: "roleUpdated",
        memberLabel: member.email ?? member.userId ?? member.memberId,
      });
    } catch (error) {
      onLifecycleEvent?.({
        type: "roleUpdateFailed",
        message: isApiError(error) ? error.detail || error.message : undefined,
      });
    }
  };

  const handleRemoveMember = async (member: MerchantMemberItem) => {
    try {
      await removeMutation.mutateAsync(member);
      onLifecycleEvent?.({
        type: "memberRemoved",
        wasInvitation: member.status === "INVITED",
      });
    } catch (error) {
      onLifecycleEvent?.({
        type: "removeFailed",
        message: isApiError(error) ? error.detail || error.message : undefined,
      });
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
                Invite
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
