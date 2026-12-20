import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import {
  FieldGroup,
  Field,
  FieldLabel,
  FieldError,
} from "@khinemyaezin/seller-ui/components/field";
import { Input } from "@khinemyaezin/seller-ui/components/input";
import { HalLinks, HateoasLink } from "@khinemyaezin/seller-api";
import { useAccount } from "@/features/merchant/api/use-account";
import { problemDetailMessage } from "@/features/merchant/lib/problem-detail";
import { AccountBasicFormValues } from "@/features/merchant/types";
import { ButtonStatus } from "@khinemyaezin/seller-ui/components/index";
import { CreateAccountRequest } from "@/features/merchant/types";
import { CreateSellerAccountResponse } from "@/features/merchant/types";
import { useRegionCountries } from "@/features/merchant/api/use-region";
import { useCountryOptions } from "@/features/merchant/ui/use-country-options";
import { NativeSelect, NativeSelectOption } from "@khinemyaezin/seller-ui/components/native-select";

export type AccountBasicFormProps = {
  link: HateoasLink;
  countriesLink?: HateoasLink;
  onSuccess?: (response: HalLinks, created?: CreateSellerAccountResponse) => void;
};

export default function AccountBasicForm({
  link,
  countriesLink,
  onSuccess,
}: AccountBasicFormProps) {
  const form = useForm<AccountBasicFormValues>({
    defaultValues: {
      displayName: "",
      primaryMarketCountryCode: "",
    },
  });
  const {
    handleSubmit,
    register,
    formState: { errors },
  } = form;
  const submitAccount = useAccount();
  const countries = useRegionCountries(countriesLink);
  const countryOptions = useCountryOptions(countries.data);

  function handleOnSubmit(value: AccountBasicFormValues) {
    if (submitAccount.isPending || submitAccount.isSuccess) return;
    const payload: CreateAccountRequest = {
      displayName: value.displayName.trim(),
      primaryMarketCountryCode: value.primaryMarketCountryCode.trim().toUpperCase(),
    };
    submitAccount.mutate(
      { link, request: payload },
      {
        onSuccess: (response: CreateSellerAccountResponse) => {
          if (onSuccess) {
            onSuccess(response._links, response);
          }
        },
        onError: (error) => {
          toast.error(problemDetailMessage(error, "Could not start your application"));
        },
      },
    );
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={handleSubmit(handleOnSubmit)}>
        <FieldGroup>
          <Field data-invalid={!!errors.displayName}>
            <FieldLabel htmlFor="displayName">Display Name</FieldLabel>
            <Input
              id="displayName"
              {...register("displayName", {
                required: "Display Name is required",
                validate: (value) => value.trim().length > 0 || "Display Name is required",
              })}
              required
              aria-invalid={Boolean(errors.displayName)}
            />
            <FieldError errors={[errors.displayName]} />
          </Field>
          <Field data-invalid={!!errors.primaryMarketCountryCode}>
            <FieldLabel htmlFor="primaryMarketCountryCode">Primary market</FieldLabel>
            <NativeSelect
              id="primaryMarketCountryCode"
              {...register("primaryMarketCountryCode", { required: "Primary market is required" })}
              disabled={countries.isLoading || countries.isError || countries.data?.length === 0}
              aria-invalid={Boolean(errors.primaryMarketCountryCode)}
            >
              <NativeSelectOption value="">
                {countries.isLoading
                  ? "Loading markets…"
                  : countries.data?.length
                    ? "Select a country"
                    : "No markets available"}
              </NativeSelectOption>
              {countryOptions.map(({ countryCode, name }) => (
                <NativeSelectOption key={countryCode} value={countryCode}>
                  {name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            {countries.isError && (
              <Button
                type="button"
                variant="link"
                size="sm"
                className="h-auto w-fit p-0"
                onClick={() => void countries.refetch()}
              >
                Retry loading markets
              </Button>
            )}
            <FieldError errors={[errors.primaryMarketCountryCode]} />
          </Field>
        </FieldGroup>

        <Button
          type="submit"
          variant="default"
          size="default"
          className="mt-6 w-full"
          disabled={
            submitAccount.isPending ||
            submitAccount.isSuccess ||
            countries.isLoading ||
            countries.isError ||
            !countries.data?.length
          }
        >
          <ButtonStatus
            status={
              submitAccount.isPending ? "pending" : submitAccount.isSuccess ? "success" : "idle"
            }
            pendingLabel="Saving…"
            successLabel="Saved"
          >
            Save & Continue
          </ButtonStatus>
        </Button>
      </form>
    </FormProvider>
  );
}
