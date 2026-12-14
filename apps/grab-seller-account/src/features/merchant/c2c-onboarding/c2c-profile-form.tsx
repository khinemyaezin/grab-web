import { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import type {
  C2CApplicationStatusResponse,
  C2cProfileFormValues,
  UpdateC2cProfileRequest,
  UpdateSellerAccountResponse,
} from "@/features/merchant/types";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { HalLinks, HateoasLink } from "@khinemyaezin/seller-api";
import { useUpdateAccount } from "@/features/merchant/api/use-account";
import AccountProfileFieldSet from "@/features/merchant/ui/account-profile-fieldset";
import AccountAddressFieldSet from "@/features/merchant/ui/account-address-fieldset";
import { FieldGroup } from "@khinemyaezin/seller-ui/components/field";
import { ButtonStatus } from "@khinemyaezin/seller-ui/components/button-status";
import { ScrollArea } from "@khinemyaezin/seller-ui/components/scroll-area";

export type AccountProfileFormProps = {
  link?: HateoasLink;
  applicationState?: C2CApplicationStatusResponse;
  onSuccess?: (links: HalLinks) => void;
};

export default function C2cAccountProfileForm({
  link,
  applicationState,
  onSuccess,
}: AccountProfileFormProps) {
  const form = useForm<C2cProfileFormValues>({
    defaultValues: {
      legalName: applicationState?.legalName ?? "",
      displayName: applicationState?.displayName ?? "",
      contactEmail: applicationState?.contactEmail ?? "",
      contactPhone: applicationState?.contactPhone ?? "",
      addressLine1: applicationState?.addressLine1 ?? "",
      addressLine2: applicationState?.addressLine2 ?? "",
      addressCity: applicationState?.addressCity ?? "",
      addressRegion: applicationState?.addressRegion ?? "",
      addressPostalCode: applicationState?.addressPostalCode ?? "",
      addressCountryCode:
        applicationState?.addressCountryCode ?? applicationState?.primaryMarketCountryCode ?? "",
    },
  });
  const { handleSubmit, reset } = form;
  const updateAccount = useUpdateAccount();

  useEffect(() => {
    if (!applicationState || form.formState.isDirty) return;
    reset({
      legalName: applicationState.legalName ?? "",
      displayName: applicationState.displayName ?? "",
      contactEmail: applicationState.contactEmail ?? "",
      contactPhone: applicationState.contactPhone ?? "",
      addressLine1: applicationState.addressLine1 ?? "",
      addressLine2: applicationState.addressLine2 ?? "",
      addressCity: applicationState.addressCity ?? "",
      addressRegion: applicationState.addressRegion ?? "",
      addressPostalCode: applicationState.addressPostalCode ?? "",
      addressCountryCode:
        applicationState.addressCountryCode ?? applicationState.primaryMarketCountryCode ?? "",
    });
  }, [applicationState, form.formState.isDirty, reset]);

  function handleOnSubmit(value: C2cProfileFormValues) {
    if (!link) return;
    const payload: UpdateC2cProfileRequest = {
      legalName: value.legalName.trim(),
      displayName: value.displayName.trim(),
      contactEmail: value.contactEmail.trim(),
      contactPhone: value.contactPhone.trim(),
      addressLine1: value.addressLine1.trim(),
      addressLine2: value.addressLine2?.trim() || undefined,
      addressCity: value.addressCity.trim(),
      addressRegion: value.addressRegion?.trim() || undefined,
      addressPostalCode: value.addressPostalCode.trim(),
      addressCountryCode: value.addressCountryCode.trim().toUpperCase(),
    };
    updateAccount.mutate(
      { link, request: payload },
      {
        onSuccess: (response: UpdateSellerAccountResponse) => {
          if (onSuccess) {
            onSuccess(response._links);
          }
        },
        onError: (error) => {
          toast.error(
            error instanceof Error && error.message.trim()
              ? error.message
              : "Could not save your profile and pickup address",
          );
        },
      },
    );
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={handleSubmit(handleOnSubmit)}>
        <ScrollArea className="h-72 pr-4">
          <FieldGroup>
            <AccountProfileFieldSet />
            <AccountAddressFieldSet />
          </FieldGroup>
        </ScrollArea>
        <Button
          type="submit"
          variant="default"
          size="default"
          className="mt-6 w-full"
          disabled={updateAccount.isPending}
        >
          <ButtonStatus
            status={
              updateAccount.isPending ? "pending" : updateAccount.isSuccess ? "success" : "idle"
            }
            pendingLabel="Saving…"
            successLabel="Saved"
          >
            Save & Continue
          </ButtonStatus>
        </Button>
      </form>
    </FormProvider>
  );
}
