import { FormProvider, useForm, useFormContext } from "react-hook-form";
import type { HateoasLink } from "@khinemyaezin/seller-api";
import { ContextBarValidationError, useContextBar } from "@khinemyaezin/seller-ui";
import { Alert, AlertDescription, AlertTitle } from "@khinemyaezin/seller-ui/components/alert";
import { Spinner } from "@khinemyaezin/seller-ui/components/spinner";
import { DEFAULT_QUICK_LISTING_FORM_VALUE } from "@/features/products/lib/quick-listing-request";
import type {
  QuickListingContextResponse,
  QuickListingFormValue,
  QuickListingLifecycleEvent,
} from "@/features/products/types";
import { ProductStatus } from "@/features/products/ui/product-status";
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
    mode: "onSubmit",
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
  const {
    handleSubmit,
    reset,
    formState: { isDirty, isSubmitting },
  } = useFormContext<QuickListingFormValue>();

  const { submit } = useQuickListingCreateSubmit({
    link: createLink,
    context,
    publicStorePath: context?.publicStorePath ?? null,
    onLifecycleEvent,
  });

  const runSave = async () => {
    if (!isReady) {
      throw new ContextBarValidationError("Store setup is still in progress.");
    }
    let valid = false;
    await handleSubmit(
      async () => {
        valid = true;
        await submit();
      },
      (errors) => {
        valid = false;
        console.error("[QuickListingCreateForm] Validation failed:", errors);
      },
    )();
    if (!valid) {
      throw new ContextBarValidationError("Form validation failed");
    }
  };

  useContextBar({
    dirty: isReady && isDirty,
    onSave: runSave,
    onDiscard: () => {
      reset(DEFAULT_QUICK_LISTING_FORM_VALUE);
    },
    groupId: "quick-listing-new",
    label: "New Listing",
  });

  return (
    <form className="space-y-6" onSubmit={handleSubmit(() => submit())}>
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

      <div className="space-y-6">
        <QuickListingDetailsFieldSet disabled={isSubmitting} />
        <QuickListingMediaFieldSet disabled={isSubmitting} />

        <QuickListingPricingFieldSet
          currencyCode={context?.currencyCode}
          currencyScale={context?.currencyScale ?? 2}
          disabled={isSubmitting}
        />
        <ProductStatus name="status" disabled={isSubmitting} />
        <QuickListingOptionalFieldSet disabled={isSubmitting} />
      </div>
    </form>
  );
}
