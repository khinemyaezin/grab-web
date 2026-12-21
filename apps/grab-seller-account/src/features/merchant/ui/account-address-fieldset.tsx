import type { HateoasLink } from "@khinemyaezin/seller-api";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@khinemyaezin/seller-ui/components/field";
import { Input } from "@khinemyaezin/seller-ui/components/input";
import { useFormContext } from "react-hook-form";
import type { AccountAddressFormValues } from "@/features/merchant/types";
import { CountrySelectField } from "@/features/merchant/ui/country-select-field";

export type AccountAddressFieldSetProps = {
  countriesLink?: HateoasLink;
};

export default function AccountAddressFieldSet({ countriesLink }: AccountAddressFieldSetProps) {
  const {
    register,
    formState: { errors },
  } = useFormContext<AccountAddressFormValues>();

  return (
    <FieldGroup>
      <Field data-invalid={!!errors.addressLine1}>
        <FieldLabel htmlFor="addressLine1">Pickup / Return Street Address</FieldLabel>
        <Input
          id="addressLine1"
          placeholder="12 Orchard Road"
          {...register("addressLine1", {
            required: "Street address is required",
            validate: (value) => value.trim().length > 0 || "Street address is required",
          })}
          required
          aria-invalid={Boolean(errors.addressLine1)}
        />
        <FieldError errors={[errors.addressLine1]} />
      </Field>

      <Field data-invalid={!!errors.addressLine2}>
        <FieldLabel htmlFor="addressLine2">Apartment / Unit (Optional)</FieldLabel>
        <Input id="addressLine2" placeholder="#04-01" {...register("addressLine2")} />
        <FieldError errors={[errors.addressLine2]} />
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field data-invalid={!!errors.addressCity}>
          <FieldLabel htmlFor="addressCity">City</FieldLabel>
          <Input
            id="addressCity"
            placeholder="Singapore"
            {...register("addressCity", {
              required: "City is required",
              validate: (value) => value.trim().length > 0 || "City is required",
            })}
            required
            aria-invalid={Boolean(errors.addressCity)}
          />
          <FieldError errors={[errors.addressCity]} />
        </Field>

        <Field data-invalid={!!errors.addressRegion}>
          <FieldLabel htmlFor="addressRegion">State / Region (Optional)</FieldLabel>
          <Input id="addressRegion" {...register("addressRegion")} />
          <FieldError errors={[errors.addressRegion]} />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Field data-invalid={!!errors.addressPostalCode}>
          <FieldLabel htmlFor="addressPostalCode">Postal Code</FieldLabel>
          <Input
            id="addressPostalCode"
            placeholder="238858"
            {...register("addressPostalCode", {
              required: "Postal code is required",
              validate: (value) => value.trim().length > 0 || "Postal code is required",
            })}
            required
            aria-invalid={Boolean(errors.addressPostalCode)}
          />
          <FieldError errors={[errors.addressPostalCode]} />
        </Field>

        <CountrySelectField<AccountAddressFormValues>
          name="addressCountryCode"
          id="addressCountryCode"
          label="Country"
          requiredMessage="Country is required"
          countriesLink={countriesLink}
        />
      </div>
    </FieldGroup>
  );
}
