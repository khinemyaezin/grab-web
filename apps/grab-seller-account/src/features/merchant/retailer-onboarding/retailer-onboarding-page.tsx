import RetailerAccountOnboardingView from "./retailer-onboarding-view";
import { useRoot } from "@/features/merchant/api/use-root";
import { OnboardingPageLayout } from "@/features/merchant/ui/onboarding-page-layout";

export default function RetailerOnboardingPage() {
  const { data: root } = useRoot();

  return (
    <OnboardingPageLayout
      title="Welcome to Seller Central"
      description="Let’s get your business started. We’ll guide you through the setup process."
    >
      {root && (
        <RetailerAccountOnboardingView
          getApplicationLink={root.getRetailerApplication}
          createApplicationLink={root.createRetailerApplication}
          listRegionCountriesLink={root.listRegionCountries}
        />
      )}
    </OnboardingPageLayout>
  );
}
