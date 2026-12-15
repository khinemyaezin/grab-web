import { useState } from "react";
import { Lock, Plus } from "lucide-react";
import { hasLink, isApiError, SellerApiLinks } from "@khinemyaezin/seller-api";
import { usePlatform } from "@khinemyaezin/seller-ui";
import { Badge } from "@khinemyaezin/seller-ui/components/badge";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@khinemyaezin/seller-ui/components/card";
import { Checkbox } from "@khinemyaezin/seller-ui/components/checkbox";
import { Label } from "@khinemyaezin/seller-ui/components/label";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import { useMerchantLink } from "@/features/merchant/api/use-root";
import {
  useAssignableAuthorities,
  useCreateRole,
  useMerchantRoles,
  useToggleRoleAuthority,
} from "@/features/staff/api/use-staff";
import { groupAuthoritiesByModule } from "@/features/staff/lib/staff-helpers";
import type { CreateRolePayload, MerchantRoleItem } from "@/features/staff/types";
import { CreateRoleDialog } from "./create-role-dialog";

export type StaffRolesViewProps = {
  merchantId: string;
};

export function StaffRolesView({ merchantId }: StaffRolesViewProps) {
  const platform = usePlatform();
  const [createOpen, setCreateOpen] = useState(false);

  const canCreate = !!useMerchantLink("createRole");
  const rolesQuery = useMerchantRoles(merchantId);
  const authoritiesQuery = useAssignableAuthorities(merchantId);
  const createRoleMutation = useCreateRole(merchantId);
  const toggleAuthorityMutation = useToggleRoleAuthority(merchantId);

  const roles = rolesQuery.data ?? [];
  const authorities = authoritiesQuery.data ?? [];
  const authorityGroups = groupAuthoritiesByModule(authorities);

  const toast = (type: "success" | "error", message: string) =>
    platform?.events.emit("shell:toast:v1", { type, message, position: "top-center" });

  const handleCreateRole = async (payload: CreateRolePayload) => {
    await createRoleMutation.mutateAsync(payload);
    toast("success", `Created role ${payload.name}`);
  };

  const handleToggleAuthority = async (
    role: MerchantRoleItem,
    authorityCode: string,
    enabled: boolean,
  ) => {
    try {
      await toggleAuthorityMutation.mutateAsync({ role, authorityCode, enabled });
      toast("success", `Updated permissions for ${role.name}`);
    } catch (error) {
      toast(
        "error",
        isApiError(error) ? error.detail || error.message : "Failed to update permission",
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold">Store roles & permissions</h2>
          <p className="text-muted-foreground text-sm">
            Define custom roles scoped to this merchant. System owner role is read-only.
          </p>
        </div>
        {canCreate && authorities.length > 0 && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-2 size-4" />
            New role
          </Button>
        )}
      </div>

      <QueryState
        isLoading={rolesQuery.isLoading || authoritiesQuery.isLoading}
        isError={rolesQuery.isError}
        errorMessage="Failed to load store roles."
      >
        <div className="grid gap-4">
          {roles.map((role) => {
            const isSystem = role.kind === "SYSTEM";
            const canMutate =
              !isSystem &&
              (hasLink(role._links, SellerApiLinks.merchantRole.grantAuthority) ||
                hasLink(role._links, SellerApiLinks.merchantRole.revokeAuthority));

            return (
              <Card key={role.code}>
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
                    <div className="grid gap-4 sm:grid-cols-2">
                      {authorityGroups.map((group) => (
                        <div key={group.moduleKey} className="space-y-2 rounded-md border p-3">
                          <div className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
                            {group.moduleKey}
                          </div>
                          <div className="space-y-2">
                            {group.items.map((item) => {
                              const checked = role.authorities.includes(item.code);
                              const id = `${role.code}-${item.code}`;
                              return (
                                <div key={item.code} className="flex items-start gap-2">
                                  <Checkbox
                                    id={id}
                                    checked={checked}
                                    disabled={!canMutate || toggleAuthorityMutation.isPending}
                                    onCheckedChange={(state) =>
                                      void handleToggleAuthority(role, item.code, state === true)
                                    }
                                  />
                                  <Label
                                    htmlFor={id}
                                    className="cursor-pointer text-sm font-normal leading-tight"
                                  >
                                    {item.name}
                                  </Label>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </QueryState>

      <CreateRoleDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        authorities={authorities}
        isSubmitting={createRoleMutation.isPending}
        onCreateRole={handleCreateRole}
      />
    </div>
  );
}
