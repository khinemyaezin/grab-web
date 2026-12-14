import { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  type RetailerApplicationStatusResponse,
  type RetailerProfileFormValues,
  type UpdateRetailerRegistrationRequest,
  type UpdateSellerAccountResponse,
} from "@/features/merchant/types";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { HalLinks, HateoasLink } from "@khinemyaezin/seller-api";
import { useUpdateAccount } from "@/features/merchant/api/use-account";
import AccountProfileFieldSet from "@/features/merchant/ui/account-profile-fieldset";
import AccountBusinessRegistrationFieldSet from "./account-business-registration-fieldset";
import { FieldGroup } from "@khinemyaezin/seller-ui/components/field";
import { ButtonStatus } from "@khinemyaezin/seller-ui/components/index";

export type RetailerProfileFormProps = {
  link?: HateoasLink;
  applicationState?: RetailerApplicationStatusResponse;
  onSuccess?: (links: HalLinks) => void;
};

export default function RetailerProfileForm({
  link,
  applicationState,
  onSuccess,
}: RetailerProfileFormProps) {
  const form = useForm<RetailerProfileFormValues>({
    defaultValues: {
      legalName: applicationState?.legalName ?? "",
      displayName: applicationState?.displayName ?? "",
      contactEmail: applicationState?.contactEmail ?? "",
      contactPhone: applicationState?.contactPhone ?? "",
      countryCode:
        applicationState?.registrationCountryCode ??
        applicationState?.primaryMarketCountryCode ??
        "",
      registrationNumber: applicationState?.registrationNumber ?? "",
    },
  });
  const { handleSubmit, reset } = form;
  const updateAccount = useUpdateAccount();

  useEffect(() => {
    if (!applicationState) return;
    reset({
      legalName: applicationState.legalName ?? "",
      displayName: applicationState.displayName ?? "",
      contactEmail: applicationState.contactEmail ?? "",
      contactPhone: applicationState.contactPhone ?? "",
      countryCode:
        applicationState.registrationCountryCode ?? applicationState.primaryMarketCountryCode ?? "",
      registrationNumber: applicationState.registrationNumber ?? "",
    });
  }, [applicationState, reset]);

  function handleOnSubmit(value: RetailerProfileFormValues) {
    if (!link) return;
    const payload: UpdateRetailerRegistrationRequest = {
      legalName: value.legalName.trim(),
      displayName: value.displayName.trim(),
      contactEmail: value.contactEmail.trim(),
      contactPhone: value.contactPhone.trim(),
      registrationCountryCode: value.countryCode.trim().toUpperCase(),
      registrationNumber: value.registrationNumber.trim(),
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
              : "Could not save business profile",
          );
        },
      },
    );
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={handleSubmit(handleOnSubmit)}>
        <FieldGroup>
          <AccountProfileFieldSet />
          <AccountBusinessRegistrationFieldSet />
        </FieldGroup>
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
