import { toast } from "sonner";
import type { HalLinks, HateoasLink } from "@khinemyaezin/seller-api";
import { useUpdateAccount } from "@/features/merchant/api/use-account";
import type {
  AccountProfileFormValues,
  UpdateBasicMerchantProfileRequest,
  UpdateC2cProfileRequest,
  UpdateRetailerRegistrationRequest,
  UpdateSellerAccountResponse,
} from "@/features/merchant/types";

export function buildBasicProfilePayload(
  value: AccountProfileFormValues,
  displayName?: string | null,
): UpdateBasicMerchantProfileRequest {
  const trimmedDisplayName = displayName?.trim();
  return {
    legalName: value.legalName.trim(),
    ...(trimmedDisplayName ? { displayName: trimmedDisplayName } : {}),
    contactEmail: value.contactEmail.trim(),
    contactPhone: value.contactPhone.trim(),
  };
}

export type UseProfileUpdateSubmitOptions = {
  link?: HateoasLink;
  fallbackErrorMessage: string;
  onSuccess?: (links: HalLinks) => void;
};

export function useProfileUpdateSubmit({
  link,
  fallbackErrorMessage,
  onSuccess,
}: UseProfileUpdateSubmitOptions) {
  const updateAccount = useUpdateAccount();

  function submitProfileUpdate(
    request: UpdateC2cProfileRequest | UpdateRetailerRegistrationRequest,
  ) {
    if (!link || updateAccount.isPending || updateAccount.isSuccess) return;
    updateAccount.mutate(
      { link, request },
      {
        onSuccess: (response: UpdateSellerAccountResponse) => {
          onSuccess?.(response._links);
        },
        onError: (error) => {
          toast.error(
            error instanceof Error && error.message.trim() ? error.message : fallbackErrorMessage,
          );
        },
      },
    );
  }

  return {
    submitProfileUpdate,
    isPending: updateAccount.isPending,
    isSuccess: updateAccount.isSuccess,
  };
}
