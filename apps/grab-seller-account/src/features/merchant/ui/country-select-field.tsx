import { Controller, useFormContext, type FieldPath, type FieldValues } from "react-hook-form";
import type { HateoasLink } from "@khinemyaezin/seller-api";
import { Field, FieldError, FieldLabel } from "@khinemyaezin/seller-ui/components/field";
import { Input } from "@khinemyaezin/seller-ui/components/input";
import { NativeSelect, NativeSelectOption } from "@khinemyaezin/seller-ui/components/native-select";
import { useRegionCountries } from "@/features/merchant/api/use-region";
import { useCountryOptions } from "@/features/merchant/ui/use-country-options";

export type CountrySelectFieldProps<TFieldValues extends FieldValues> = {
  name: FieldPath<TFieldValues>;
  id: string;
  label: string;
  requiredMessage: string;
  countriesLink?: HateoasLink;
  placeholder?: string;
};

const ISO_COUNTRY_CODE_PATTERN = /^[A-Za-z]{2}$/;

export function CountrySelectField<TFieldValues extends FieldValues>({
  name,
  id,
  label,
  requiredMessage,
  countriesLink,
  placeholder = "SG",
}: CountrySelectFieldProps<TFieldValues>) {
  const { control } = useFormContext<TFieldValues>();
  const countries = useRegionCountries(countriesLink);
  const countryOptions = useCountryOptions(countries.data);
  const isSelectMode = Boolean(countriesLink && (countries.isLoading || countryOptions.length > 0));

  return (
    <Controller
      name={name}
      control={control}
      rules={{
        required: requiredMessage,
        ...(isSelectMode
          ? {}
          : {
              pattern: {
                value: ISO_COUNTRY_CODE_PATTERN,
                message: "Must be a 2-letter ISO country code",
              },
            }),
      }}
      render={({ field, fieldState }) => {
        const value = typeof field.value === "string" ? field.value : "";

        if (isSelectMode) {
          const hasMatchingOption = countryOptions.some((option) => option.countryCode === value);
          return (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={id}>{label}</FieldLabel>
              <NativeSelect
                {...field}
                id={id}
                value={value}
                disabled={countries.isLoading}
                required
                aria-invalid={fieldState.invalid}
              >
                <NativeSelectOption value="">
                  {countries.isLoading ? "Loading countries…" : "Select a country"}
                </NativeSelectOption>
                {value && !hasMatchingOption && (
                  <NativeSelectOption value={value}>{value}</NativeSelectOption>
                )}
                {countryOptions.map((option) => (
                  <NativeSelectOption key={option.countryCode} value={option.countryCode}>
                    {option.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              <FieldError errors={[fieldState.error]} />
            </Field>
          );
        }

        return (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <Input
              {...field}
              id={id}
              value={value}
              maxLength={2}
              placeholder={placeholder}
              required
              aria-invalid={fieldState.invalid}
            />
            <FieldError errors={[fieldState.error]} />
          </Field>
        );
      }}
    />
  );
}
