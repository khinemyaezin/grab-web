import type { HateoasLink } from "@khinemyaezin/seller-api";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@khinemyaezin/seller-ui/components/field";
import { Input } from "@khinemyaezin/seller-ui/components/input";
import { useFormContext } from "react-hook-form";
import type { AccountBusinessRegistrationFormValues } from "@/features/merchant/types";
import { CountrySelectField } from "@/features/merchant/ui/country-select-field";

export type AccountBusinessRegistrationFieldSetProps = {
  countriesLink?: HateoasLink;
};

export default function AccountBusinessRegistrationFieldSet({
  countriesLink,
}: AccountBusinessRegistrationFieldSetProps) {
  const {
    register,
    formState: { errors },
  } = useFormContext<AccountBusinessRegistrationFormValues>();
  return (
    <FieldGroup>
      <div className="grid grid-cols-2 gap-4">
        <Field data-invalid={!!errors.registrationNumber}>
          <FieldLabel htmlFor="registrationNumber">Registration Number</FieldLabel>
          <Input
            id="registrationNumber"
            {...register("registrationNumber", {
              required: "Registration Number is required",
              validate: (value) => value.trim().length > 0 || "Registration Number is required",
            })}
            required
            aria-invalid={Boolean(errors.registrationNumber)}
          />
          <FieldError errors={[errors.registrationNumber]} />
        </Field>
        <CountrySelectField<AccountBusinessRegistrationFormValues>
          name="countryCode"
          id="countryCode"
          label="Registration Country"
          requiredMessage="Registration Country is required"
          countriesLink={countriesLink}
        />
      </div>
    </FieldGroup>
  );
}
