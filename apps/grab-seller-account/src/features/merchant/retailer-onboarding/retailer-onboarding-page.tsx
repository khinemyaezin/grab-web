import RetailerAccountOnboardingView from "./retailer-onboarding-view";
import {
  useOnboardingApplications,
  useRegionCountriesLink,
} from "@/features/merchant/api/use-root";
import { OnboardingPageLayout } from "@/features/merchant/ui/onboarding-page-layout";

export default function RetailerOnboardingPage() {
  const { data: applications } = useOnboardingApplications();
  const listRegionCountriesLink = useRegionCountriesLink();

  return (
    <OnboardingPageLayout
      title="Welcome to Seller Central"
      description="Let’s get your business started. We’ll guide you through the setup process."
    >
      {applications && (
        <RetailerAccountOnboardingView
          getApplicationLink={applications.getB2cApplication}
          createApplicationLink={applications.createB2cApplication}
          listRegionCountriesLink={listRegionCountriesLink}
        />
      )}
    </OnboardingPageLayout>
  );
}
