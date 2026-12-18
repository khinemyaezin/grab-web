import { Link } from "react-router";
import { Ellipsis, Lock } from "lucide-react";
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
import { ROLE_KIND, type MerchantRoleItem } from "@/features/staff/types";

export type StaffRolesTableProps = {
  roles: MerchantRoleItem[];
};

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
          const isSystem = role.kind === ROLE_KIND.SYSTEM;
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
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" aria-label={`Actions for ${role.name}`}>
                      <Ellipsis />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuGroup>
                      <DropdownMenuItem asChild>
                        <Link to={encodeURIComponent(role.code)}>
                          Manage
                        </Link>
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
