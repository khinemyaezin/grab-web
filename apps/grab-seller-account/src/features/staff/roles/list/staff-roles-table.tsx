import { Link } from "react-router";
import { Lock } from "lucide-react";
import { hasLink, SellerApiLinks } from "@khinemyaezin/seller-api";
import { Badge } from "@khinemyaezin/seller-ui/components/badge";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@khinemyaezin/seller-ui/components/table";
import type { MerchantRoleItem } from "@/features/staff/types";

export type StaffRolesTableProps = {
  roles: MerchantRoleItem[];
};

function canMutateRole(role: MerchantRoleItem): boolean {
  if (role.kind === "SYSTEM") {
    return false;
  }
  return (
    hasLink(role._links, SellerApiLinks.merchantRole.grantAuthority) ||
    hasLink(role._links, SellerApiLinks.merchantRole.revokeAuthority)
  );
}

export function StaffRolesTable({ roles }: StaffRolesTableProps) {
  if (roles.length === 0) {
    return (
      <div className="text-muted-foreground p-6 text-center text-sm">No store roles found.</div>
    );
  }

  return (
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
          const isSystem = role.kind === "SYSTEM";
          const canMutate = canMutateRole(role);
          const permissionCount = role.authorities.length;

          return (
            <TableRow key={role.code}>
              <TableCell>
                <div className="font-medium">{role.name}</div>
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
                <Button variant={canMutate ? "outline" : "ghost"} size="sm" asChild>
                  <Link to={encodeURIComponent(role.code)}>
                    {canMutate ? "Manage permissions" : "View permissions"}
                  </Link>
                </Button>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
