import { useMemo } from "react";
import { FormProvider, useForm } from "react-hook-form";
import type { HalLinks, HateoasLink } from "@khinemyaezin/seller-api";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { ButtonStatus } from "@khinemyaezin/seller-ui/components/button-status";
import { FieldGroup } from "@khinemyaezin/seller-ui/components/field";
import {
  buildBasicProfilePayload,
  useProfileUpdateSubmit,
} from "@/features/merchant/onboarding/use-profile-update-submit";
import type {
  C2CApplicationStatusResponse,
  C2cProfileFormValues,
  UpdateC2cProfileRequest,
} from "@/features/merchant/types";
import AccountAddressFieldSet from "@/features/merchant/ui/account-address-fieldset";
import AccountProfileFieldSet from "@/features/merchant/ui/account-profile-fieldset";

export type AccountProfileFormProps = {
  link?: HateoasLink;
  countriesLink?: HateoasLink;
  applicationState?: C2CApplicationStatusResponse;
  initialDisplayName?: string;
  initialMarketCountryCode?: string;
  onSuccess?: (links: HalLinks) => void;
};

function toC2cProfileFormValues(
  applicationState?: C2CApplicationStatusResponse,
  initialMarketCountryCode?: string,
): C2cProfileFormValues {
  return {
    legalName: applicationState?.legalName ?? "",
    contactEmail: applicationState?.contactEmail ?? "",
    contactPhone: applicationState?.contactPhone ?? "",
    addressLine1: applicationState?.addressLine1 ?? "",
    addressLine2: applicationState?.addressLine2 ?? "",
    addressCity: applicationState?.addressCity ?? "",
    addressRegion: applicationState?.addressRegion ?? "",
    addressPostalCode: applicationState?.addressPostalCode ?? "",
    addressCountryCode:
      applicationState?.addressCountryCode ??
      applicationState?.primaryMarketCountryCode ??
      initialMarketCountryCode ??
      "",
  };
}

export default function C2cAccountProfileForm({
  link,
  countriesLink,
  applicationState,
  initialDisplayName,
  initialMarketCountryCode,
  onSuccess,
}: AccountProfileFormProps) {
  const values = useMemo(
    () => toC2cProfileFormValues(applicationState, initialMarketCountryCode),
    [applicationState, initialMarketCountryCode],
  );

  const form = useForm<C2cProfileFormValues>({
    values,
    resetOptions: { keepDirtyValues: true },
  });

  const { submitProfileUpdate, isPending, isSuccess } = useProfileUpdateSubmit({
    link,
    fallbackErrorMessage: "Could not save your profile and pickup address",
    onSuccess,
  });

  function handleOnSubmit(value: C2cProfileFormValues) {
    if (isPending || isSuccess) return;
    const payload: UpdateC2cProfileRequest = {
      ...buildBasicProfilePayload(value, applicationState?.displayName ?? initialDisplayName),
      addressLine1: value.addressLine1.trim(),
      addressLine2: value.addressLine2?.trim() || undefined,
      addressCity: value.addressCity.trim(),
      addressRegion: value.addressRegion?.trim() || undefined,
      addressPostalCode: value.addressPostalCode.trim(),
      addressCountryCode: value.addressCountryCode.trim().toUpperCase(),
    };
    submitProfileUpdate(payload);
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(handleOnSubmit)} className="space-y-6">
        <section className="space-y-3">
          <h3 className="text-sm font-medium text-muted-foreground">Contact Details</h3>
          <FieldGroup>
            <AccountProfileFieldSet legalNameLabel="Full Name" />
          </FieldGroup>
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-medium text-muted-foreground">Pickup / Return Address</h3>
          <FieldGroup>
            <AccountAddressFieldSet countriesLink={countriesLink} />
          </FieldGroup>
        </section>

        <Button
          type="submit"
          variant="default"
          size="default"
          className="w-full"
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
