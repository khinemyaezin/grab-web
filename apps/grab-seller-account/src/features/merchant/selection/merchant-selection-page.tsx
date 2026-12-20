import { usePlatform } from "@khinemyaezin/seller-ui";
import { OnboardingPageLayout } from "@/features/merchant/ui/onboarding-page-layout";
import type { InvitationsLifecycleEvent } from "@/features/staff/types";
import MerchantTypeSelectionView from "./merchant-selection-view";

export default function MerchantSelectionpage() {
  const platform = usePlatform();

  const handleInvitationsEvent = (event: InvitationsLifecycleEvent) => {
    switch (event.type) {
      case "invitationAccepted":
        platform?.events.emit("shell:toast:v1", {
          type: "success",
          message: event.merchantDisplayName
            ? `Joined ${event.merchantDisplayName}. Select your store context to continue.`
            : "Invitation accepted. Select your store context to continue.",
          position: "top-center",
        });
        break;
      case "invitationAcceptFailed":
        platform?.events.emit("shell:toast:v1", {
          type: "error",
          message: event.message ?? "Failed to accept invitation",
          position: "top-center",
        });
        break;
    }
  };

  return (
    <OnboardingPageLayout
      title="Welcome to Seller Central"
      description="Let’s get your business started."
    >
      <MerchantTypeSelectionView onInvitationsLifecycleEvent={handleInvitationsEvent} />
    </OnboardingPageLayout>
  );
}
