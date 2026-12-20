import type { HateoasLink } from "@khinemyaezin/seller-api";
import OnboardingWizard, {
  type OnboardingWizardStep,
} from "@/features/merchant/ui/onboarding-wizard";
import AccountOnboardingStatus from "@/features/merchant/ui/account-onboarding-status";
import AccountBasicForm from "@/features/merchant/ui/account-basic-form";
import RetailerProfileForm from "./retailer-profile-form";
import AccountOnboardingSubmit from "@/features/merchant/ui/account-onboarding-submit";
import { Skeleton } from "@khinemyaezin/seller-ui/components/index";
import {
  useOnboardingFlow,
  type OnboardingStepId,
} from "@/features/merchant/onboarding/use-onboarding-flow";
import { LockedStep } from "@/features/merchant/ui/locked-step";
import type { RetailerApplicationStatusResponse } from "@/features/merchant/types";

export type AccountOnboardingViewProps = {
  listRegionCountriesLink?: HateoasLink;
  createApplicationLink?: HateoasLink;
  getApplicationLink?: HateoasLink;
  onSuccess?: () => void;
};

export default function RetailerAccountOnboardingView({
  createApplicationLink,
  getApplicationLink,
  listRegionCountriesLink,
  onSuccess,
}: AccountOnboardingViewProps) {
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
    variant: "retailer",
  });

  const businessState = applicationState as RetailerApplicationStatusResponse | undefined;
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
      description: "Enter your store name and primary market to create an account",
      content: effectiveCreateLink ? (
        <AccountBasicForm
          link={effectiveCreateLink}
          countriesLink={listRegionCountriesLink}
          onSuccess={onBasicInfoSuccess}
        />
      ) : (
        <LockedStep>Account setup is not available right now.</LockedStep>
      ),
    },
    {
      id: "profile-details",
      title: "Business Profile",
      description: "Add legal, contact, and business registration details",
      content: completeProfileLink ? (
        <RetailerProfileForm
          link={completeProfileLink}
          countriesLink={listRegionCountriesLink}
          applicationState={businessState}
          initialDisplayName={initialDisplayName}
          initialMarketCountryCode={initialMarketCountryCode}
          onSuccess={onProfileSuccess}
        />
      ) : (
        <LockedStep>Profile setup is not available right now.</LockedStep>
      ),
    },
    {
      id: "review",
      title: "Submit for Review",
      description: "Review your details and submit your application for approval.",
      content: submitApplicationLink ? (
        <AccountOnboardingSubmit
          link={submitApplicationLink}
          applicationId={applicationId}
          summary={businessState}
          onSuccess={onSubmitSuccess}
        />
      ) : (
        <LockedStep>Account setup is not available right now.</LockedStep>
      ),
    },
  ];

  return <OnboardingWizard steps={steps} activeStepId={activeStepId} />;
}
