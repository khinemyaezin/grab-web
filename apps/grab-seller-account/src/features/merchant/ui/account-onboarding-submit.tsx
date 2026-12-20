import { Button } from "@khinemyaezin/seller-ui/components/button";
import { Badge } from "@khinemyaezin/seller-ui/components/badge";
import type { HateoasLink } from "@khinemyaezin/seller-api";
import { toast } from "sonner";
import { useAccountApplicationSubmit } from "@/features/merchant/api/use-account";
import { ButtonStatus } from "@khinemyaezin/seller-ui/components/index";

export type OnboardingApplicationSummary = {
  merchantId?: string | null;
  displayName?: string | null;
  primaryMarketCountryCode?: string | null;
  legalName?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  registrationCountryCode?: string | null;
  registrationNumber?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  addressCity?: string | null;
  addressRegion?: string | null;
  addressPostalCode?: string | null;
  addressCountryCode?: string | null;
  completedBasicInfo?: boolean;
  completedContactInfo?: boolean;
  completedBusinessRegistration?: boolean;
  completedAddressInfo?: boolean;
};

export type AccountOnboardingSubmitProps = {
  link: HateoasLink;
  applicationId?: string;
  summary?: OnboardingApplicationSummary;
  submitLabel?: string;
  description?: string;
  onSuccess?: () => void;
};

export default function AccountOnboardingSubmit({
  link,
  applicationId,
  summary,
  submitLabel = "Submit for Review",
  description = "Review your saved details below and submit your application for platform review.",
  onSuccess,
}: AccountOnboardingSubmitProps) {
  const submitApplication = useAccountApplicationSubmit();

  async function handleOnSubmit() {
    if (submitApplication.isPending || submitApplication.isSuccess) return;

    const resolvedApplicationId = applicationId ?? summary?.merchantId ?? "";
    if (!resolvedApplicationId) {
      toast.error("Application identifier is missing");
      return;
    }

    try {
      await submitApplication.mutateAsync({ link, applicationId: resolvedApplicationId });
      onSuccess?.();
    } catch (error) {
      toast.error(
        error instanceof Error && error.message.trim()
          ? error.message
          : "Could not submit your application",
      );
    }
  }

  const formattedAddress = summary
    ? [
        summary.addressLine1,
        summary.addressLine2,
        summary.addressCity,
        summary.addressRegion,
        summary.addressPostalCode,
        summary.addressCountryCode,
      ]
        .filter((part) => Boolean(part && part.trim()))
        .join(", ")
    : "";

  return (
    <div className="space-y-5">
      <div className="rounded-lg border bg-muted/20 p-4 space-y-3">
        <div>
          <p className="font-medium">Your application is ready</p>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p>
        </div>

        {summary && (
          <div className="space-y-3 border-t pt-3 text-sm">
            <div className="flex flex-wrap gap-2">
              {summary.completedBasicInfo && (
                <Badge variant="secondary">Account Basics Complete</Badge>
              )}
              {summary.completedContactInfo && (
                <Badge variant="secondary">Contact Info Complete</Badge>
              )}
              {summary.completedBusinessRegistration && (
                <Badge variant="secondary">Business Registration Complete</Badge>
              )}
              {summary.completedAddressInfo && (
                <Badge variant="secondary">Pickup / Return Address Complete</Badge>
              )}
            </div>
            <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {summary.displayName && (
                <div>
                  <dt className="text-xs text-muted-foreground">Display Name</dt>
                  <dd className="font-medium">{summary.displayName}</dd>
                </div>
              )}
              {summary.primaryMarketCountryCode && (
                <div>
                  <dt className="text-xs text-muted-foreground">Primary Market</dt>
                  <dd className="font-medium">{summary.primaryMarketCountryCode}</dd>
                </div>
              )}
              {summary.legalName && (
                <div>
                  <dt className="text-xs text-muted-foreground">Legal Name</dt>
                  <dd className="font-medium">{summary.legalName}</dd>
                </div>
              )}
              {summary.contactEmail && (
                <div>
                  <dt className="text-xs text-muted-foreground">Contact Email</dt>
                  <dd className="font-medium">{summary.contactEmail}</dd>
                </div>
              )}
              {summary.contactPhone && (
                <div>
                  <dt className="text-xs text-muted-foreground">Contact Phone</dt>
                  <dd className="font-medium">{summary.contactPhone}</dd>
                </div>
              )}
              {(summary.registrationCountryCode || summary.registrationNumber) && (
                <div>
                  <dt className="text-xs text-muted-foreground">Business Registration</dt>
                  <dd className="font-medium">
                    {[summary.registrationCountryCode, summary.registrationNumber]
                      .filter(Boolean)
                      .join(" · ")}
                  </dd>
                </div>
              )}
              {formattedAddress && (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-muted-foreground">Pickup / Return Address</dt>
                  <dd className="font-medium">{formattedAddress}</dd>
                </div>
              )}
            </dl>
          </div>
        )}
      </div>

      <Button
        type="button"
        className="w-full"
        onClick={handleOnSubmit}
        disabled={submitApplication.isPending || submitApplication.isSuccess}
      >
        <ButtonStatus
          status={
            submitApplication.isPending
              ? "pending"
              : submitApplication.isSuccess
                ? "success"
                : "idle"
          }
          pendingLabel="Submitting…"
          successLabel="Submitted"
        >
          {submitLabel}
        </ButtonStatus>
      </Button>
    </div>
  );
}
