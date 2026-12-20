import C2cAccountOnboardingView from "./c2c-onboarding-view";
import {
  useOnboardingApplications,
  useRegionCountriesLink,
} from "@/features/merchant/api/use-root";
import { OnboardingPageLayout } from "@/features/merchant/ui/onboarding-page-layout";

export default function C2cOnboardingPage() {
  const { data: applications } = useOnboardingApplications();
  const listRegionCountriesLink = useRegionCountriesLink();

  return (
    <OnboardingPageLayout
      title="Welcome to Seller Central"
      description="Let’s get your business started. We’ll guide you through the setup process."
    >
      {applications && (
        <C2cAccountOnboardingView
          createApplicationLink={applications.createC2cApplication}
          getApplicationLink={applications.getC2cApplication}
          listRegionCountriesLink={listRegionCountriesLink}
        />
      )}
    </OnboardingPageLayout>
  );
}
