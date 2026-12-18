import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  isApiError,
  resolveLink,
  resolveUrlTemplate,
  SellerApiLinks,
} from "@khinemyaezin/seller-api";
import {
  invalidateMerchantRolesQueries,
  useGrantRoleAuthority,
  useRevokeRoleAuthority,
} from "@/features/staff/api";
import type {
  EditRoleFormValues,
  MerchantRoleItem,
  StaffRolesLifecycleEvent,
} from "@/features/staff/types";

function diffRoleAuthorities(
  initial: string[],
  next: string[],
): { toGrant: string[]; toRevoke: string[] } {
  const initialSet = new Set(initial);
  const nextSet = new Set(next);
  return {
    toGrant: next.filter((code) => !initialSet.has(code)),
    toRevoke: initial.filter((code) => !nextSet.has(code)),
  };
}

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
  const queryClient = useQueryClient();
  const grantMutation = useGrantRoleAuthority();
  const revokeMutation = useRevokeRoleAuthority();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (values: EditRoleFormValues): Promise<void> => {
    const grantTemplateLink = resolveLink(role._links, SellerApiLinks.merchantRole.grantAuthority);
    const revokeTemplateLink = resolveLink(
      role._links,
      SellerApiLinks.merchantRole.revokeAuthority,
    );
    if (!grantTemplateLink && !revokeTemplateLink) {
      return;
    }

    const { toGrant, toRevoke } = diffRoleAuthorities(role.authorities, values.authorityCodes);
    const grantsToRun = grantTemplateLink ? toGrant : [];
    const revokesToRun = revokeTemplateLink ? toRevoke : [];

    if (grantsToRun.length === 0 && revokesToRun.length === 0) {
      return;
    }

    setIsSubmitting(true);
    let mutatedCount = 0;

    try {
      for (const authorityCode of grantsToRun) {
        const link = resolveUrlTemplate({ authorityCode }, grantTemplateLink!);
        await grantMutation.mutateAsync({ link });
        mutatedCount += 1;
      }
      for (const authorityCode of revokesToRun) {
        const link = resolveUrlTemplate({ authorityCode }, revokeTemplateLink!);
        await revokeMutation.mutateAsync({ link });
        mutatedCount += 1;
      }
      onLifecycleEvent?.({ type: "authorityUpdated", roleName: role.name });
    } catch (error) {
      const message = isApiError(error)
        ? error.detail || error.message
        : "Failed to update permissions.";
      onLifecycleEvent?.({ type: "authorityUpdateFailed", message });
      throw error;
    } finally {
      if (mutatedCount > 0) {
        await invalidateMerchantRolesQueries(queryClient, merchantId);
      }
      setIsSubmitting(false);
    }
  };

  return {
    submit,
    isPending: isSubmitting || grantMutation.isPending || revokeMutation.isPending,
  };
}
