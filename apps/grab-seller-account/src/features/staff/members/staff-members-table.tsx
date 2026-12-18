import { useState } from "react";
import { Ellipsis } from "lucide-react";
import { resolveLink, SellerApiLinks, type HateoasLink } from "@khinemyaezin/seller-api";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@khinemyaezin/seller-ui/components/alert-dialog";
import { Badge } from "@khinemyaezin/seller-ui/components/badge";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@khinemyaezin/seller-ui/components/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@khinemyaezin/seller-ui/components/table";
import {
  MEMBER_STATUS,
  type MemberStatus,
  type MerchantMemberItem,
  type MerchantRoleItem,
} from "@/features/staff/types";

const MERCHANT_ADMIN_ROLE = "MERCHANT_ADMIN";

const STATUS_BADGE_VARIANT: Record<MemberStatus, "default" | "outline" | "secondary"> = {
  [MEMBER_STATUS.ACTIVE]: "default",
  [MEMBER_STATUS.INVITED]: "outline",
  [MEMBER_STATUS.REMOVED]: "secondary",
};

function isSoleActiveAdmin(
  member: MerchantMemberItem,
  allMembers: MerchantMemberItem[],
): boolean {
  if (member.role !== MERCHANT_ADMIN_ROLE || member.status !== MEMBER_STATUS.ACTIVE) {
    return false;
  }
  const activeAdminCount = allMembers.filter(
    (entry) => entry.role === MERCHANT_ADMIN_ROLE && entry.status === MEMBER_STATUS.ACTIVE,
  ).length;
  return activeAdminCount <= 1;
}

type ConfirmRemovalTarget = {
  member: MerchantMemberItem;
  removeLink: HateoasLink;
};

export type StaffMembersTableProps = {
  members: MerchantMemberItem[];
  allMembers: MerchantMemberItem[];
  roles: MerchantRoleItem[];
  canInvite: boolean;
  isMutating: boolean;
  onEditRole: (updateRoleLink: HateoasLink, member: MerchantMemberItem) => void;
  onRemoveMember: (removeMemberLink: HateoasLink, member: MerchantMemberItem) => Promise<void>;
  onReinviteMember: (member: MerchantMemberItem) => void;
};

export function StaffMembersTable({
  members,
  allMembers,
  roles,
  canInvite,
  isMutating,
  onEditRole,
  onRemoveMember,
  onReinviteMember,
}: StaffMembersTableProps) {
  const [confirmTarget, setConfirmTarget] = useState<ConfirmRemovalTarget | null>(null);

  if (members.length === 0) {
    return (
      <div className="text-muted-foreground p-6 text-center text-sm">
        No matching team members found.
      </div>
    );
  }

  return (
    <>
      <Table className="[&_tr>*:first-child]:pl-(--card-spacing) [&_tr>*:last-child]:pr-(--card-spacing)">
        <TableHeader>
          <TableRow className="bg-muted">
            <TableHead>Member</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Joined / Invited</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {members.map((member) => {
            const soleAdmin = isSoleActiveAdmin(member, allMembers);
            const updateRoleLink = soleAdmin
              ? undefined
              : resolveLink(member._links, SellerApiLinks.merchantMember.updateRole);
            const removeMemberLink = soleAdmin
              ? undefined
              : resolveLink(member._links, SellerApiLinks.merchantMember.removeMember);
            const isRemovedWithEmail =
              member.status === MEMBER_STATUS.REMOVED && canInvite && Boolean(member.email);
            const hasActions = Boolean(updateRoleLink || removeMemberLink || isRemovedWithEmail);
            const roleLabel = roles.find((role) => role.code === member.role)?.name ?? member.role;
            const memberLabel = member.email ?? member.userId ?? member.memberId;

            return (
              <TableRow key={member.memberId}>
                <TableCell>
                  <div className="font-medium">{member.email}</div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{roleLabel}</Badge>
                    {soleAdmin && (
                      <span className="text-muted-foreground text-xs">Sole admin</span>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={STATUS_BADGE_VARIANT[member.status]}>{member.status}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {new Date(member.joinedAt ?? member.createdAt).toLocaleDateString()}
                </TableCell>
                <TableCell className="text-right">
                  {hasActions && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          disabled={isMutating}
                          aria-label={`Actions for ${memberLabel}`}
                        >
                          <Ellipsis />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuGroup>
                          {updateRoleLink && (
                            <DropdownMenuItem
                              disabled={isMutating}
                              onClick={() => onEditRole(updateRoleLink, member)}
                            >
                              Change role
                            </DropdownMenuItem>
                          )}
                          {isRemovedWithEmail && (
                            <DropdownMenuItem
                              disabled={isMutating}
                              onClick={() => onReinviteMember(member)}
                            >
                              Re-invite
                            </DropdownMenuItem>
                          )}
                          {removeMemberLink && (
                            <DropdownMenuItem
                              variant="destructive"
                              disabled={isMutating}
                              onClick={() =>
                                setConfirmTarget({ member, removeLink: removeMemberLink })
                              }
                            >
                              {member.status === MEMBER_STATUS.INVITED ? "Cancel invite" : "Remove"}
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <AlertDialog
        open={confirmTarget !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmTarget?.member.status === MEMBER_STATUS.INVITED
                ? "Cancel pending invitation?"
                : "Remove staff member?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmTarget?.member.status === MEMBER_STATUS.INVITED
                ? `This will cancel the invitation for ${confirmTarget.member.email ?? confirmTarget.member.userId ?? confirmTarget.member.memberId}.`
                : `${confirmTarget?.member.email ?? confirmTarget?.member.userId ?? confirmTarget?.member.memberId} will immediately lose access to this merchant account and active sessions will be signed out.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (confirmTarget) {
                  void onRemoveMember(confirmTarget.removeLink, confirmTarget.member);
                }
                setConfirmTarget(null);
              }}
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
