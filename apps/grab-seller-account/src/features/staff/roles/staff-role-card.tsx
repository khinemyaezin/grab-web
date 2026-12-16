import { Lock } from "lucide-react";
import { hasLink, SellerApiLinks } from "@khinemyaezin/seller-api";
import { Badge } from "@khinemyaezin/seller-ui/components/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@khinemyaezin/seller-ui/components/card";
import type { AuthorityGroup, MerchantRoleItem } from "@/features/staff/types";
import { AuthorityGroupsGrid } from "../ui/authority-groups-grid";

export type StaffRoleCardProps = {
  role: MerchantRoleItem;
  authorityGroups: AuthorityGroup[];
  isMutating: boolean;
  onToggleAuthority: (role: MerchantRoleItem, authorityCode: string, enabled: boolean) => void;
};

export function StaffRoleCard({
  role,
  authorityGroups,
  isMutating,
  onToggleAuthority,
}: StaffRoleCardProps) {
  const isSystem = role.kind === "SYSTEM";
  const canMutate =
    !isSystem &&
    (hasLink(role._links, SellerApiLinks.merchantRole.grantAuthority) ||
      hasLink(role._links, SellerApiLinks.merchantRole.revokeAuthority));

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <CardTitle className="text-base">{role.name}</CardTitle>
            <Badge variant={isSystem ? "secondary" : "outline"}>{role.code}</Badge>
            {isSystem && (
              <Badge variant="outline" className="gap-1">
                <Lock className="size-3" />
                System
              </Badge>
            )}
          </div>
          {role.description && (
            <CardDescription className="mt-1">{role.description}</CardDescription>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {isSystem ? (
          <div className="flex flex-wrap gap-1.5">
            {role.authorities.map((authCode) => (
              <Badge key={authCode} variant="outline">
                {authCode}
              </Badge>
            ))}
          </div>
        ) : (
          <AuthorityGroupsGrid
            groups={authorityGroups}
            selectedCodes={role.authorities}
            idPrefix={role.code}
            disabled={!canMutate || isMutating}
            onToggle={(code, enabled) => onToggleAuthority(role, code, enabled)}
          />
        )}
      </CardContent>
    </Card>
  );
}
