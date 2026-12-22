import { Controller, useFormContext } from "react-hook-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@khinemyaezin/seller-ui/components/card";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@khinemyaezin/seller-ui/components/field";
import { Input } from "@khinemyaezin/seller-ui/components/input";
import {
  validateQuickListingPrice,
  validateQuickListingQuantity,
} from "@/features/products/lib/quick-listing-request";
import type { QuickListingFormValue } from "@/features/products/types";

export type QuickListingPricingFieldSetProps = {
  currencyCode?: string | null;
  currencyScale: number;
  allowZeroQuantity?: boolean;
  disabled?: boolean;
};

export function QuickListingPricingFieldSet({
  currencyCode,
  currencyScale,
  allowZeroQuantity = false,
  disabled = false,
}: QuickListingPricingFieldSetProps) {
  const { control } = useFormContext<QuickListingFormValue>();
  const priceStep = currencyScale > 0 ? `0.${"0".repeat(currencyScale - 1)}1` : "1";

  return (
    <Card>
      <CardHeader>
        <CardTitle>Price &amp; Quantity</CardTitle>
        <CardDescription>
          {currencyCode
            ? `Fixed price in ${currencyCode}. Stock ships from your Home Dispatch location.`
            : "Fixed price and available stock."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <Controller
            control={control}
            name="priceAmount"
            rules={{
              validate: (value) => validateQuickListingPrice(value),
            }}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="quick-list-price">
                  Price {currencyCode ? `(${currencyCode})` : ""}
                </FieldLabel>
                <Input
                  id="quick-list-price"
                  type="number"
                  min="0"
                  step={priceStep}
                  inputMode="decimal"
                  placeholder={currencyScale > 0 ? "0.00" : "0"}
                  disabled={disabled}
                  aria-invalid={fieldState.invalid}
                  {...field}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />

          <Controller
            control={control}
            name="quantity"
            rules={{
              validate: (value) => validateQuickListingQuantity(value, allowZeroQuantity),
            }}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="quick-list-quantity">Quantity available</FieldLabel>
                <Input
                  id="quick-list-quantity"
                  type="number"
                  min={allowZeroQuantity ? "0" : "1"}
                  step="1"
                  inputMode="numeric"
                  disabled={disabled}
                  aria-invalid={fieldState.invalid}
                  {...field}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        </FieldGroup>
      </CardContent>
    </Card>
  );
}
