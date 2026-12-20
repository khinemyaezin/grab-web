import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ArrowLeftIcon, Trash2Icon } from "lucide-react";
import {
  isApiError,
  resolveLink,
  SellerApiLinks,
  type HateoasLink,
} from "@khinemyaezin/seller-api";
import { Alert, AlertDescription, AlertTitle } from "@khinemyaezin/seller-ui/components/alert";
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
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { ButtonGroup } from "@khinemyaezin/seller-ui/components/button-group";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import { Header } from "@khinemyaezin/seller-ui/layout/header";
import { useAssignableAuthorities, useMerchantRoles, useRemoveRole } from "@/features/staff/api";
import type { StaffRolesLifecycleEvent } from "@/features/staff/types";
import { RoleEditForm } from "./role-edit-form";

export type RoleEditViewProps = {
  merchantId: string;
  roleCode: string;
  listRolesLink: HateoasLink;
  listAuthoritiesLink?: HateoasLink;
  onLifecycleEvent?: (event: StaffRolesLifecycleEvent) => void;
};

export function RoleEditView({
  merchantId,
  roleCode,
  listRolesLink,
  listAuthoritiesLink,
  onLifecycleEvent,
}: RoleEditViewProps) {
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);
  const rolesQuery = useMerchantRoles(listRolesLink, merchantId);
  const authoritiesQuery = useAssignableAuthorities(listAuthoritiesLink, merchantId);
  const removeMutation = useRemoveRole(merchantId);

  const roles = rolesQuery.data ?? [];
  const authorities = authoritiesQuery.data ?? [];
  const role = roles.find((entry) => entry.code === roleCode) ?? null;
  const removeRoleLink = role
    ? resolveLink(role._links, SellerApiLinks.merchantRole.removeRole)
    : undefined;

  useEffect(() => {
    if (role?.name) {
      onLifecycleEvent?.({ type: "titleResolved", title: role.name });
    }
  }, [role?.name, onLifecycleEvent]);

  const handleRemove = async () => {
    if (!role || !removeRoleLink) {
      return;
    }
    try {
      await removeMutation.mutateAsync({ link: removeRoleLink });
      onLifecycleEvent?.({ type: "roleRemoved", roleName: role.name });
    } catch (error) {
      onLifecycleEvent?.({
        type: "roleRemoveFailed",
        message: isApiError(error) ? error.detail || error.message : undefined,
      });
    }
  };

  return (
    <>
      <Header
        title={role?.name ?? "Edit role"}
        description={
          role?.description ??
          "Configure merchant-scoped permissions granted to staff assigned this role."
        }
      >
        <ButtonGroup>
          <Button type="button" variant="secondary" asChild>
            <Link to=".." className="flex items-center gap-2" aria-label="Back to permissions">
              <ArrowLeftIcon />
            </Link>
          </Button>
          {removeRoleLink && (
            <Button
              type="button"
              variant="destructive"
              disabled={removeMutation.isPending}
              onClick={() => setConfirmRemoveOpen(true)}
            >
              <Trash2Icon />
              Remove
            </Button>
          )}
        </ButtonGroup>
      </Header>

      <QueryState
        isLoading={rolesQuery.isLoading || authoritiesQuery.isLoading}
        isError={rolesQuery.isError || authoritiesQuery.isError}
        errorMessage="Failed to load role permissions."
      >
        {!role ? (
          <Alert>
            <AlertTitle>Role not found</AlertTitle>
            <AlertDescription>
              The requested role could not be found for this merchant.
            </AlertDescription>
          </Alert>
        ) : (
          <RoleEditForm
            merchantId={merchantId}
            role={role}
            authorities={authorities}
            onLifecycleEvent={onLifecycleEvent}
          />
        )}
      </QueryState>

      <AlertDialog open={confirmRemoveOpen} onOpenChange={setConfirmRemoveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove role?</AlertDialogTitle>
            <AlertDialogDescription>
              {role
                ? `This will permanently delete "${role.name}". Roles assigned to active staff members or pending invitations cannot be removed.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmRemoveOpen(false);
                void handleRemove();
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
