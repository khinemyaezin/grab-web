import { useEffect, useState } from "react";
import { FormProvider, useForm, useFormContext } from "react-hook-form";
import { ExternalLink } from "lucide-react";
import type { HateoasLink } from "@khinemyaezin/seller-api";
import { ContextBarValidationError, useContextBar } from "@khinemyaezin/seller-ui";
import { Alert, AlertDescription, AlertTitle } from "@khinemyaezin/seller-ui/components/alert";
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
import { ProductStatus } from "@/features/products/ui/product-status";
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
    mode: "onSubmit",
  });
  const { reset } = methods;

  useEffect(() => {
    reset(toQuickListingFormValue(props.detail) ?? DEFAULT_QUICK_LISTING_FORM_VALUE);
  }, [props.detail, reset]);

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
  const {
    handleSubmit,
    reset,
    formState: { isDirty, isSubmitting },
  } = useFormContext<QuickListingFormValue>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const readOnly = !canUpdate;
  const publicStorePath = outcome?.publicStorePath ?? detail.publicStorePath ?? null;
  const isBusy = isSubmitting || readOnly;

  const { submit } = useQuickListingUpdateSubmit({
    link: updateLink,
    detail,
    onLifecycleEvent,
  });

  const runSave = async () => {
    if (readOnly) {
      throw new ContextBarValidationError("Listing cannot be updated.");
    }
    setSubmitError(null);
    let valid = false;
    await handleSubmit(
      async () => {
        valid = true;
        try {
          await submit();
        } catch (error) {
          if (!(error instanceof ContextBarValidationError)) {
            setSubmitError(
              formatError(error, "Could not update your listing. Your inputs are safe."),
            );
          }
          throw error;
        }
      },
      (errors) => {
        valid = false;
        console.error("[QuickListingEditForm] Validation failed:", errors);
      },
    )();
    if (!valid) {
      throw new ContextBarValidationError("Form validation failed");
    }
  };

  useContextBar({
    dirty: !readOnly && isDirty,
    onSave: runSave,
    onDiscard: () => {
      setSubmitError(null);
      reset(toQuickListingFormValue(detail) ?? DEFAULT_QUICK_LISTING_FORM_VALUE);
    },
    groupId: "quick-listing-edit",
    label: "Edit Listing",
  });

  return (
    <form className="space-y-6" onSubmit={handleSubmit(() => submit())}>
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
        <QuickListingDetailsFieldSet disabled={isBusy} />
        <QuickListingMediaFieldSet disabled={isBusy} />
        <QuickListingPricingFieldSet
          currencyCode={detail.currencyCode}
          currencyScale={detail.currencyScale}
          allowZeroQuantity
          disabled={isBusy}
        />
        <ProductStatus name="status" disabled={isBusy} />
        <QuickListingOptionalFieldSet
          disabled={isBusy}
          defaultOpen={Boolean(detail.description || detail.barcode)}
        />
      </div>
    </form>
  );
}
