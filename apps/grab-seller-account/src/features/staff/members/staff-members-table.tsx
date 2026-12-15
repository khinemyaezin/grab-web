import { useState } from "react";
import { hasLink, SellerApiLinks } from "@khinemyaezin/seller-api";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@khinemyaezin/seller-ui/components/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@khinemyaezin/seller-ui/components/table";
import { isSoleActiveAdmin } from "@/features/staff/lib/staff-helpers";
import type { MemberStatus, MerchantMemberItem, MerchantRoleItem } from "@/features/staff/types";

const STATUS_BADGE_VARIANT: Record<MemberStatus, "default" | "outline" | "secondary"> = {
  ACTIVE: "default",
  INVITED: "outline",
  REMOVED: "secondary",
};

export type StaffMembersTableProps = {
  members: MerchantMemberItem[];
  allMembers: MerchantMemberItem[];
  roles: MerchantRoleItem[];
  canInvite: boolean;
  isMutating: boolean;
  onChangeRole: (member: MerchantMemberItem, newRole: string) => Promise<void>;
  onRemoveMember: (member: MerchantMemberItem) => Promise<void>;
  onReinviteMember: (member: MerchantMemberItem) => void;
};

export function StaffMembersTable({
  members,
  allMembers,
  roles,
  canInvite,
  isMutating,
  onChangeRole,
  onRemoveMember,
  onReinviteMember,
}: StaffMembersTableProps) {
  const [confirmTarget, setConfirmTarget] = useState<MerchantMemberItem | null>(null);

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
            const canUpdateRole =
              !soleAdmin && hasLink(member._links, SellerApiLinks.merchantMember.updateRole);
            const canRemove =
              !soleAdmin && hasLink(member._links, SellerApiLinks.merchantMember.removeMember);
            const isRemovedWithEmail = member.status === "REMOVED" && canInvite && !!member.email;

            return (
              <TableRow key={member.memberId}>
                <TableCell>
                  <div className="font-medium">{member.email ?? member.userId}</div>
                  {member.email && (
                    <div className="text-muted-foreground text-xs">{member.userId}</div>
                  )}
                </TableCell>
                <TableCell>
                  {canUpdateRole ? (
                    <Select
                      value={member.role}
                      disabled={isMutating}
                      onValueChange={(nextRole) => {
                        if (nextRole !== member.role) {
                          void onChangeRole(member, nextRole);
                        }
                      }}
                    >
                      <SelectTrigger
                        className="w-44"
                        aria-label={`Role for ${member.email ?? member.userId}`}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {roles.map((role) => (
                          <SelectItem key={role.code} value={role.code}>
                            {role.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{member.role}</Badge>
                      {soleAdmin && (
                        <span className="text-muted-foreground text-xs">Sole admin</span>
                      )}
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant={STATUS_BADGE_VARIANT[member.status]}>{member.status}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {new Date(member.joinedAt ?? member.createdAt).toLocaleDateString()}
                </TableCell>
                <TableCell className="text-right">
                  {canRemove && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isMutating}
                      onClick={() => setConfirmTarget(member)}
                    >
                      {member.status === "INVITED" ? "Cancel invite" : "Remove"}
                    </Button>
                  )}
                  {isRemovedWithEmail && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isMutating}
                      onClick={() => onReinviteMember(member)}
                    >
                      Re-invite
                    </Button>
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
              {confirmTarget?.status === "INVITED"
                ? "Cancel pending invitation?"
                : "Remove staff member?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmTarget?.status === "INVITED"
                ? `This will cancel the invitation for ${confirmTarget?.email ?? confirmTarget?.userId}.`
                : `${confirmTarget?.email ?? confirmTarget?.userId} will immediately lose access to this merchant account and active sessions will be signed out.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (confirmTarget) {
                  void onRemoveMember(confirmTarget);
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
