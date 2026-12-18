import { isApiError, resolveLink, SellerApiLinks } from "@khinemyaezin/seller-api";
import { useUpdateRole } from "@/features/staff/api";
import type {
  EditRoleFormValues,
  MerchantRoleItem,
  StaffRolesLifecycleEvent,
} from "@/features/staff/types";

export type UseRoleEditSubmitOptions = {
  merchantId: string;
  role: MerchantRoleItem;
  onLifecycleEvent?: (event: StaffRolesLifecycleEvent) => void;
};

export function useRoleEditSubmit({
  merchantId,
  role,
  onLifecycleEvent,
}: UseRoleEditSubmitOptions) {
  const updateMutation = useUpdateRole(merchantId);

  const submit = async (values: EditRoleFormValues): Promise<void> => {
    const updateLink = resolveLink(role._links, SellerApiLinks.merchantRole.updateRole);
    if (!updateLink) {
      return;
    }

    const request = {
      name: values.name.trim(),
      description: values.description?.trim() || null,
      active: values.active,
      authorityCodes: values.authorityCodes,
    };

    try {
      const updated = await updateMutation.mutateAsync({ link: updateLink, request });
      onLifecycleEvent?.({
        type: "roleUpdated",
        roleName: updated?.name ?? request.name,
      });
    } catch (error) {
      const message = isApiError(error) ? error.detail || error.message : "Failed to update role.";
      onLifecycleEvent?.({ type: "roleUpdateFailed", message });
      throw error;
    }
  };

  return {
    submit,
    isPending: updateMutation.isPending,
  };
}
