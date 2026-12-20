import { useState } from "react";
import { Link } from "react-router";
import { Ellipsis, Lock } from "lucide-react";
import {
  resolveLink,
  SellerApiLinks,
  type HateoasLink,
  type PageInfo,
} from "@khinemyaezin/seller-api";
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
import { Pager } from "@khinemyaezin/seller-ui/components/pager";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@khinemyaezin/seller-ui/components/table";
import { ROLE_KIND, type MerchantRoleItem } from "@/features/staff/types";

type ConfirmRemovalTarget = {
  role: MerchantRoleItem;
  removeLink: HateoasLink;
};

export type StaffRolesTableProps = {
  roles: MerchantRoleItem[];
  page?: PageInfo;
  isMutating?: boolean;
  onPageChange?: (page: number) => void;
  onRemoveRole?: (removeRoleLink: HateoasLink, role: MerchantRoleItem) => Promise<void>;
};

export function StaffRolesTable({
  roles,
  page,
  isMutating = false,
  onPageChange,
  onRemoveRole,
}: StaffRolesTableProps) {
  const [confirmTarget, setConfirmTarget] = useState<ConfirmRemovalTarget | null>(null);
  const showPagination = (page?.totalPages ?? 0) > 1;

  if (roles.length === 0) {
    return (
      <div className="text-muted-foreground p-6 text-center text-sm">No store roles found.</div>
    );
  }

  return (
    <>
      <Table className="[&_tr>*:first-child]:pl-(--card-spacing) [&_tr>*:last-child]:pr-(--card-spacing)">
        <TableHeader>
          <TableRow className="bg-muted">
            <TableHead>Role</TableHead>
            <TableHead>Code</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Permissions</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {roles.map((role) => {
            const isSystem = role.kind === ROLE_KIND.SYSTEM;
            const permissionCount = role.authorities.length;
            const removeRoleLink = onRemoveRole
              ? resolveLink(role._links, SellerApiLinks.merchantRole.removeRole)
              : undefined;

            return (
              <TableRow key={role.code}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{role.name}</span>
                    {!role.active && <Badge variant="secondary">Inactive</Badge>}
                  </div>
                  {role.description && (
                    <div className="text-muted-foreground text-xs">{role.description}</div>
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant={isSystem ? "secondary" : "outline"}>{role.code}</Badge>
                </TableCell>
                <TableCell>
                  {isSystem ? (
                    <Badge variant="outline" className="gap-1">
                      <Lock className="size-3" />
                      System
                    </Badge>
                  ) : (
                    <Badge variant="outline">Custom</Badge>
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {permissionCount} {permissionCount === 1 ? "permission" : "permissions"}
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        disabled={isMutating}
                        aria-label={`Actions for ${role.name}`}
                      >
                        <Ellipsis />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuGroup>
                        <DropdownMenuItem asChild>
                          <Link to={encodeURIComponent(role.code)}>Manage</Link>
                        </DropdownMenuItem>
                        {removeRoleLink && (
                          <DropdownMenuItem
                            variant="destructive"
                            disabled={isMutating}
                            onClick={() => setConfirmTarget({ role, removeLink: removeRoleLink })}
                          >
                            Remove
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
        {showPagination && (
          <TableFooter className="bg-transparent">
            <TableRow>
              <TableCell colSpan={5} className="px-(--card-spacing)">
                <div className="flex w-full items-center justify-between py-3">
                  <span className="text-muted-foreground grow">
                    Showing {page ? page.number * page.size + 1 : 0} -{" "}
                    {page ? page.number * page.size + roles.length : 0} of {page?.totalElements}{" "}
                    roles
                  </span>
                  {page && <Pager className="justify-end" onPageChange={onPageChange} {...page} />}
                </div>
              </TableCell>
            </TableRow>
          </TableFooter>
        )}
      </Table>

      <AlertDialog
        open={confirmTarget !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove role?</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmTarget
                ? `This will permanently delete "${confirmTarget.role.name}". Roles assigned to active staff members or pending invitations cannot be removed.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (confirmTarget && onRemoveRole) {
                  void onRemoveRole(confirmTarget.removeLink, confirmTarget.role);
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
