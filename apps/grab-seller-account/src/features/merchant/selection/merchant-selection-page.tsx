import MerchantTypeSelectionView from "./merchant-selection-view";
import { OnboardingPageLayout } from "@/features/merchant/ui/onboarding-page-layout";

export default function MerchantSelectionpage() {
  return (
    <OnboardingPageLayout
      title="Welcome to Seller Central"
      description="Let’s get your business started."
    >
      <MerchantTypeSelectionView />
    </OnboardingPageLayout>
  );
}
