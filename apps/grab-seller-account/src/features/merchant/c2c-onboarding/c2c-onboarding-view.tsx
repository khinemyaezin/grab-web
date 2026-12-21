import type { HateoasLink } from "@khinemyaezin/seller-api";
import AccountBasicForm from "@/features/merchant/ui/account-basic-form";
import AccountOnboardingSubmit from "@/features/merchant/ui/account-onboarding-submit";
import OnboardingWizard, {
  type OnboardingWizardStep,
} from "@/features/merchant/ui/onboarding-wizard";
import C2cAccountProfileForm from "./c2c-profile-form";
import AccountOnboardingStatus from "@/features/merchant/ui/account-onboarding-status";
import { Skeleton } from "@khinemyaezin/seller-ui/components/index";
import { useRegionCountriesLink } from "@/features/merchant/api/use-root";
import {
  useOnboardingFlow,
  type OnboardingStepId,
} from "@/features/merchant/onboarding/use-onboarding-flow";
import { LockedStep } from "@/features/merchant/ui/locked-step";
import type { C2CApplicationStatusResponse } from "@/features/merchant/types";

export type AccountOnboardingViewProps = {
  listRegionCountriesLink?: HateoasLink;
  createApplicationLink?: HateoasLink;
  getApplicationLink?: HateoasLink;
  onSuccess?: () => void;
};

export default function C2cAccountOnboardingView({
  createApplicationLink,
  getApplicationLink,
  listRegionCountriesLink,
  onSuccess,
}: AccountOnboardingViewProps) {
  const regionCountriesLink = useRegionCountriesLink();
  const countriesLink = listRegionCountriesLink ?? regionCountriesLink;
  const {
    activeStepId,
    applicationId,
    applicationState,
    initialDisplayName,
    initialMarketCountryCode,
    completeProfileLink,
    submitApplicationLink,
    reapplyLink,
    onBasicInfoSuccess,
    onProfileSuccess,
    onSubmitSuccess,
    resetToNewApplication,
  } = useOnboardingFlow({
    createApplicationLink,
    getApplicationLink,
    onSuccess,
    variant: "c2c",
  });

  const c2cState = applicationState as C2CApplicationStatusResponse | undefined;
  const effectiveCreateLink = reapplyLink ?? createApplicationLink;

  if (!activeStepId) {
    return (
      <div className="flex w-full max-w-xs flex-col gap-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    );
  }

  if (applicationState?.status && applicationState.status !== "DRAFT") {
    return (
      <AccountOnboardingStatus
        accountStatus={applicationState.status}
        merchantType={applicationState.type}
        onReapply={reapplyLink ? resetToNewApplication : undefined}
      />
    );
  }

  const steps: OnboardingWizardStep<OnboardingStepId>[] = [
    {
      id: "account-registration",
      title: "Account Registration",
      description: "Enter your store name and primary market to open your personal shop",
      content: effectiveCreateLink ? (
        <AccountBasicForm
          link={effectiveCreateLink}
          countriesLink={countriesLink}
          onSuccess={onBasicInfoSuccess}
        />
      ) : (
        <LockedStep>Account setup is not available right now.</LockedStep>
      ),
    },
    {
      id: "profile-details",
      title: "Contact & Pickup Address",
      description: "Add your contact details and pickup/return address.",
      content: completeProfileLink ? (
        <C2cAccountProfileForm
          link={completeProfileLink}
          countriesLink={countriesLink}
          applicationState={c2cState}
          initialDisplayName={initialDisplayName}
          initialMarketCountryCode={initialMarketCountryCode}
          onSuccess={onProfileSuccess}
        />
      ) : (
        <LockedStep>Account setup is not available right now.</LockedStep>
      ),
    },
    {
      id: "review",
      title: "Review & Activate",
      description: "Confirm your details to activate your personal store.",
      content: submitApplicationLink ? (
        <AccountOnboardingSubmit
          link={submitApplicationLink}
          applicationId={applicationId}
          summary={c2cState}
          submitLabel="Activate Store"
          description="Review your saved contact and pickup/return address details, then activate your personal store."
          onSuccess={onSubmitSuccess}
        />
      ) : (
        <LockedStep>Account setup is not available right now.</LockedStep>
      ),
    },
  ];

  return <OnboardingWizard steps={steps} activeStepId={activeStepId} />;
}
