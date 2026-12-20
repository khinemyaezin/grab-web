import { useMemo } from "react";
import { FormProvider, useForm } from "react-hook-form";
import type { HalLinks, HateoasLink } from "@khinemyaezin/seller-api";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { FieldGroup } from "@khinemyaezin/seller-ui/components/field";
import { ButtonStatus } from "@khinemyaezin/seller-ui/components/index";
import {
  buildBasicProfilePayload,
  useProfileUpdateSubmit,
} from "@/features/merchant/onboarding/use-profile-update-submit";
import type {
  RetailerApplicationStatusResponse,
  RetailerProfileFormValues,
  UpdateRetailerRegistrationRequest,
} from "@/features/merchant/types";
import AccountProfileFieldSet from "@/features/merchant/ui/account-profile-fieldset";
import AccountBusinessRegistrationFieldSet from "./account-business-registration-fieldset";

export type RetailerProfileFormProps = {
  link?: HateoasLink;
  countriesLink?: HateoasLink;
  applicationState?: RetailerApplicationStatusResponse;
  initialDisplayName?: string;
  initialMarketCountryCode?: string;
  onSuccess?: (links: HalLinks) => void;
};

function toRetailerProfileFormValues(
  applicationState?: RetailerApplicationStatusResponse,
  initialMarketCountryCode?: string,
): RetailerProfileFormValues {
  return {
    legalName: applicationState?.legalName ?? "",
    contactEmail: applicationState?.contactEmail ?? "",
    contactPhone: applicationState?.contactPhone ?? "",
    countryCode:
      applicationState?.registrationCountryCode ??
      applicationState?.primaryMarketCountryCode ??
      initialMarketCountryCode ??
      "",
    registrationNumber: applicationState?.registrationNumber ?? "",
  };
}

export default function RetailerProfileForm({
  link,
  countriesLink,
  applicationState,
  initialDisplayName,
  initialMarketCountryCode,
  onSuccess,
}: RetailerProfileFormProps) {
  const values = useMemo(
    () => toRetailerProfileFormValues(applicationState, initialMarketCountryCode),
    [applicationState, initialMarketCountryCode],
  );

  const form = useForm<RetailerProfileFormValues>({
    values,
    resetOptions: { keepDirtyValues: true },
  });

  const { submitProfileUpdate, isPending, isSuccess } = useProfileUpdateSubmit({
    link,
    fallbackErrorMessage: "Could not save business profile",
    onSuccess,
  });

  function handleOnSubmit(value: RetailerProfileFormValues) {
    if (isPending || isSuccess) return;
    const payload: UpdateRetailerRegistrationRequest = {
      ...buildBasicProfilePayload(value, applicationState?.displayName ?? initialDisplayName),
      registrationCountryCode: value.countryCode.trim().toUpperCase(),
      registrationNumber: value.registrationNumber.trim().toUpperCase(),
    };
    submitProfileUpdate(payload);
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(handleOnSubmit)}>
        <FieldGroup>
          <AccountProfileFieldSet legalNameLabel="Legal Business Name" />
          <AccountBusinessRegistrationFieldSet countriesLink={countriesLink} />
        </FieldGroup>
        <Button
          type="submit"
          variant="default"
          size="default"
          className="mt-6 w-full"
          disabled={isPending || isSuccess}
        >
          <ButtonStatus
            status={isPending ? "pending" : isSuccess ? "success" : "idle"}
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
