import { useState } from "react";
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
import {
  MEMBER_STATUS,
  type InviteStaffFormValues,
  type MerchantMemberItem,
  type StaffMembersLifecycleEvent,
  type UpdateMemberRoleFormValues,
} from "@/features/staff/types";
import { InviteStaffDialog } from "./invite-staff-dialog";
import {
  ALL_MEMBER_STATUS,
  StaffMembersFilter,
  type MemberStatusFilter,
} from "./staff-members-filter";
import { StaffMembersTable } from "./staff-members-table";
import { UpdateMemberRoleDialog } from "./update-member-role-dialog";

function filterMembers(
  members: MerchantMemberItem[],
  statusFilter: MemberStatusFilter,
  searchTerm: string,
): MerchantMemberItem[] {
  const normalizedSearch = searchTerm.trim().toLowerCase();
  return members.filter((member) => {
    const matchesStatus = statusFilter === ALL_MEMBER_STATUS || member.status === statusFilter;
    if (!matchesStatus) {
      return false;
    }
    if (!normalizedSearch) {
      return true;
    }
    const emailMatch = member.email?.toLowerCase().includes(normalizedSearch) ?? false;
    const roleMatch = member.role.toLowerCase().includes(normalizedSearch);
    const userIdMatch = member.userId?.toLowerCase().includes(normalizedSearch) ?? false;
    return emailMatch || roleMatch || userIdMatch;
  });
}

type RoleEditTarget = {
  member: MerchantMemberItem;
  updateRoleLink: HateoasLink;
};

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

  const [statusFilter, setStatusFilter] = useState<MemberStatusFilter>(ALL_MEMBER_STATUS);
  const [searchTerm, setSearchTerm] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [reinviteEmail, setReinviteEmail] = useState<string>("");
  const [reinviteRole, setReinviteRole] = useState<string | undefined>(undefined);
  const [roleEditTarget, setRoleEditTarget] = useState<RoleEditTarget | null>(null);

  const membersQuery = useMerchantMembers(listMembersLink, merchantId);
  const rolesQuery = useMerchantRoles(listRolesLink, merchantId);
  const inviteMutation = useInviteMember(merchantId);
  const updateRoleMutation = useUpdateMemberRole(merchantId);
  const removeMutation = useRemoveMember(merchantId);

  const allMembers = membersQuery.data ?? [];
  const filteredMembers = filterMembers(allMembers, statusFilter, searchTerm);
  const assignableRoles = (rolesQuery.data ?? []).filter((role) => role.active && role.assignable);
  const isMutating =
    inviteMutation.isPending || updateRoleMutation.isPending || removeMutation.isPending;

  const handleInvite = async (values: InviteStaffFormValues) => {
    if (!inviteMemberLink) {
      return;
    }
    await inviteMutation.mutateAsync({ link: inviteMemberLink, request: values });
    onLifecycleEvent?.({ type: "invited", email: values.email });
  };

  const handleUpdateRole = async (values: UpdateMemberRoleFormValues) => {
    if (!roleEditTarget) {
      return;
    }
    try {
      await updateRoleMutation.mutateAsync({
        link: roleEditTarget.updateRoleLink,
        request: { role: values.role },
      });
      onLifecycleEvent?.({
        type: "roleUpdated",
        memberLabel:
          roleEditTarget.member.email ??
          roleEditTarget.member.userId ??
          roleEditTarget.member.memberId,
      });
    } catch (error) {
      onLifecycleEvent?.({
        type: "roleUpdateFailed",
        message: isApiError(error) ? error.detail || error.message : undefined,
      });
      throw error;
    }
  };

  const handleRemoveMember = async (removeMemberLink: HateoasLink, member: MerchantMemberItem) => {
    try {
      await removeMutation.mutateAsync({ link: removeMemberLink });
      onLifecycleEvent?.({
        type: "memberRemoved",
        wasInvitation: member.status === MEMBER_STATUS.INVITED,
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

  const handleEditRole = (updateRoleLink: HateoasLink, member: MerchantMemberItem) => {
    setRoleEditTarget({ updateRoleLink, member });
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
              <Button variant="outline" onClick={handleOpenNewInvite}>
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
            onEditRole={handleEditRole}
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

      <UpdateMemberRoleDialog
        open={roleEditTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRoleEditTarget(null);
          }
        }}
        member={roleEditTarget?.member ?? null}
        roles={assignableRoles}
        isSubmitting={updateRoleMutation.isPending}
        onUpdateRole={handleUpdateRole}
      />
    </>
  );
}
