import C2cAccountOnboardingView from "./c2c-onboarding-view";
import { useRoot } from "@/features/merchant/api/use-root";
import { OnboardingPageLayout } from "@/features/merchant/ui/onboarding-page-layout";

export default function C2cOnboardingPage() {
  const { data: root } = useRoot();

  return (
    <OnboardingPageLayout
      title="Welcome to Seller Central"
      description="Let’s get your business started. We’ll guide you through the setup process."
    >
      {root && (
        <C2cAccountOnboardingView
          createApplicationLink={root.createC2cApplication}
          getApplicationLink={root.getC2cApplication}
        />
      )}
    </OnboardingPageLayout>
  );
}
