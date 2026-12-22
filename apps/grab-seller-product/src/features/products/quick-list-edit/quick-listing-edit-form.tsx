import { useState } from "react";
import { FormProvider, useForm, useFormContext } from "react-hook-form";
import { ExternalLink } from "lucide-react";
import type { HateoasLink } from "@khinemyaezin/seller-api";
import { Alert, AlertDescription, AlertTitle } from "@khinemyaezin/seller-ui/components/alert";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { Spinner } from "@khinemyaezin/seller-ui/components/spinner";
import { formatError } from "@/features/products/lib/error-formatter";
import {
  DEFAULT_QUICK_LISTING_FORM_VALUE,
  toQuickListingFormValue,
} from "@/features/products/lib/quick-listing-request";
import type {
  QuickListingDetailResponse,
  QuickListingFormValue,
  QuickListingLifecycleEvent,
  QuickListingOutcome,
} from "@/features/products/types";
import { QuickListingDetailsFieldSet } from "@/features/products/ui/quick-listing-details-fieldset";
import { QuickListingMediaFieldSet } from "@/features/products/ui/quick-listing-media-fieldset";
import { QuickListingOptionalFieldSet } from "@/features/products/ui/quick-listing-optional-fieldset";
import { QuickListingPricingFieldSet } from "@/features/products/ui/quick-listing-pricing-fieldset";
import { useQuickListingUpdateSubmit } from "./use-quick-listing-update-submit";

export type QuickListingEditFormProps = {
  detail: QuickListingDetailResponse;
  updateLink: HateoasLink;
  canUpdate: boolean;
  outcome: QuickListingOutcome | null;
  onLifecycleEvent?: (event: QuickListingLifecycleEvent) => void;
};

export function QuickListingEditForm(props: QuickListingEditFormProps) {
  const methods = useForm<QuickListingFormValue>({
    defaultValues: toQuickListingFormValue(props.detail) ?? DEFAULT_QUICK_LISTING_FORM_VALUE,
    mode: "onTouched",
  });

  return (
    <FormProvider {...methods}>
      <QuickListingEditFormBody {...props} />
    </FormProvider>
  );
}

function QuickListingEditFormBody({
  detail,
  updateLink,
  canUpdate,
  outcome,
  onLifecycleEvent,
}: QuickListingEditFormProps) {
  const { handleSubmit } = useFormContext<QuickListingFormValue>();
  const [submittingMode, setSubmittingMode] = useState<"publish" | "save" | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const isAlreadyActive = detail.status === "ACTIVE";
  const publicStorePath = outcome?.publicStorePath ?? detail.publicStorePath ?? null;
  const isBusy = submittingMode !== null;

  const { submit } = useQuickListingUpdateSubmit({
    link: updateLink,
    detail,
    onLifecycleEvent,
  });

  const runAction = (publishNow: boolean) =>
    handleSubmit(async () => {
      if (isBusy || !canUpdate) {
        return;
      }
      setSubmitError(null);
      setSubmittingMode(publishNow ? "publish" : "save");
      try {
        await submit(publishNow);
      } catch (error) {
        setSubmitError(formatError(error, "Could not update your listing. Your inputs are safe."));
      } finally {
        setSubmittingMode(null);
      }
    });

  return (
    <form className="space-y-6" onSubmit={(event) => event.preventDefault()}>
      {outcome ? (
        <Alert>
          <AlertTitle>{outcome.published ? "Listing updated" : "Draft updated"}</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center gap-3">
            <span>Your changes have been saved.</span>
            {publicStorePath ? (
              <a
                href={publicStorePath}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center font-medium underline"
              >
                View in my store <ExternalLink className="ml-1 size-3.5" />
              </a>
            ) : null}
          </AlertDescription>
        </Alert>
      ) : null}

      {submitError ? (
        <Alert variant="destructive">
          <AlertTitle>Unable to update listing</AlertTitle>
          <AlertDescription>{submitError}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-6">
        <QuickListingMediaFieldSet disabled={isBusy} />
        <QuickListingDetailsFieldSet disabled={isBusy} />
        <QuickListingPricingFieldSet
          currencyCode={detail.currencyCode}
          currencyScale={detail.currencyScale}
          allowZeroQuantity
          disabled={isBusy}
        />
        <QuickListingOptionalFieldSet
          disabled={isBusy}
          defaultOpen={Boolean(detail.description || detail.barcode)}
        />
      </div>

      {canUpdate ? (
        <div className="flex flex-wrap items-center justify-end gap-3 border-t pt-4">
          {!isAlreadyActive ? (
            <Button
              type="button"
              variant="outline"
              disabled={isBusy}
              onClick={() => void runAction(false)()}
            >
              {submittingMode === "save" ? (
                <>
                  <Spinner className="mr-2 size-4" /> Saving...
                </>
              ) : (
                "Save Draft"
              )}
            </Button>
          ) : null}
          <Button type="button" disabled={isBusy} onClick={() => void runAction(true)()}>
            {submittingMode === "publish" ? (
              <>
                <Spinner className="mr-2 size-4" /> Saving...
              </>
            ) : isAlreadyActive ? (
              "Save Changes"
            ) : (
              "Publish to My Store now"
            )}
          </Button>
        </div>
      ) : null}
    </form>
  );
}
