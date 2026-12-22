import { useState } from "react";
import { FormProvider, useForm, useFormContext } from "react-hook-form";
import type { HateoasLink } from "@khinemyaezin/seller-api";
import { Alert, AlertDescription, AlertTitle } from "@khinemyaezin/seller-ui/components/alert";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { Spinner } from "@khinemyaezin/seller-ui/components/spinner";
import { formatError } from "@/features/products/lib/error-formatter";
import { DEFAULT_QUICK_LISTING_FORM_VALUE } from "@/features/products/lib/quick-listing-request";
import type {
  QuickListingContextResponse,
  QuickListingFormValue,
  QuickListingLifecycleEvent,
} from "@/features/products/types";
import { QuickListingDetailsFieldSet } from "@/features/products/ui/quick-listing-details-fieldset";
import { QuickListingMediaFieldSet } from "@/features/products/ui/quick-listing-media-fieldset";
import { QuickListingOptionalFieldSet } from "@/features/products/ui/quick-listing-optional-fieldset";
import { QuickListingPricingFieldSet } from "@/features/products/ui/quick-listing-pricing-fieldset";
import { useQuickListingCreateSubmit } from "./use-quick-listing-create-submit";

export type QuickListingCreateFormProps = {
  createLink: HateoasLink;
  context?: QuickListingContextResponse;
  isReady: boolean;
  onLifecycleEvent?: (event: QuickListingLifecycleEvent) => void;
};

export function QuickListingCreateForm(props: QuickListingCreateFormProps) {
  const methods = useForm<QuickListingFormValue>({
    defaultValues: DEFAULT_QUICK_LISTING_FORM_VALUE,
    mode: "onTouched",
  });

  return (
    <FormProvider {...methods}>
      <QuickListingCreateFormBody {...props} />
    </FormProvider>
  );
}

function QuickListingCreateFormBody({
  createLink,
  context,
  isReady,
  onLifecycleEvent,
}: QuickListingCreateFormProps) {
  const { handleSubmit } = useFormContext<QuickListingFormValue>();
  const [submittingMode, setSubmittingMode] = useState<"publish" | "draft" | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const isBusy = submittingMode !== null;

  const { submit } = useQuickListingCreateSubmit({
    link: createLink,
    context,
    publicStorePath: context?.publicStorePath ?? null,
    onLifecycleEvent,
  });

  const runAction = (publishNow: boolean) =>
    handleSubmit(async () => {
      if (!isReady || isBusy) {
        return;
      }
      setSubmitError(null);
      setSubmittingMode(publishNow ? "publish" : "draft");
      try {
        await submit(publishNow);
      } catch (error) {
        setSubmitError(formatError(error, "Could not save your listing. Your inputs are safe."));
      } finally {
        setSubmittingMode(null);
      }
    });

  return (
    <form className="space-y-6" onSubmit={(event) => event.preventDefault()}>
      {!isReady ? (
        <Alert>
          <Spinner className="size-4" />
          <AlertTitle>Setting up your store</AlertTitle>
          <AlertDescription>
            We are finishing your Home Dispatch location and store region currency. Publishing will
            unlock automatically once setup completes.
          </AlertDescription>
        </Alert>
      ) : null}

      {submitError ? (
        <Alert variant="destructive">
          <AlertTitle>Unable to save listing</AlertTitle>
          <AlertDescription>{submitError}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-6">
        <QuickListingDetailsFieldSet disabled={isBusy} />
        <QuickListingMediaFieldSet disabled={isBusy} />

        <QuickListingPricingFieldSet
          currencyCode={context?.currencyCode}
          currencyScale={context?.currencyScale ?? 2}
          disabled={isBusy}
        />
        <QuickListingOptionalFieldSet disabled={isBusy} />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t pt-4">
        <Button
          type="button"
          variant="outline"
          disabled={!isReady || isBusy}
          onClick={() => void runAction(false)()}
        >
          {submittingMode === "draft" ? (
            <>
              <Spinner className="mr-2 size-4" /> Saving...
            </>
          ) : (
            "Save as Draft"
          )}
        </Button>
        <Button type="button" disabled={!isReady || isBusy} onClick={() => void runAction(true)()}>
          {submittingMode === "publish" ? (
            <>
              <Spinner className="mr-2 size-4" /> Publishing...
            </>
          ) : (
            "Publish to My Store now"
          )}
        </Button>
      </div>
    </form>
  );
}
