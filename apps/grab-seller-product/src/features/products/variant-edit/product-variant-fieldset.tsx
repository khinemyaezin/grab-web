import { Input } from "@khinemyaezin/seller-ui/components/index";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@khinemyaezin/seller-ui/components/field";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { validateBarcode } from "@/features/products/lib/barcode-validation";
import { validateStandaloneSku } from "@/features/products/lib/validate-product-skus";
import type { ProductVariantForm } from "@/features/products/types";

export default function ProductVariantFieldSet() {
  const { control } = useFormContext<ProductVariantForm>();
  const name = useWatch({ control, name: "name" });

  return (
    <FieldSet>
      <FieldLegend>Variant Information</FieldLegend>
      <FieldDescription>Name is derived from its options.</FieldDescription>
      <FieldGroup>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Field>
            <FieldLabel htmlFor="variant-info-name">Name</FieldLabel>
            <Input id="variant-info-name" value={name ?? ""} readOnly aria-readonly="true" />
          </Field>
          <Controller
            control={control}
            name="sku"
            rules={{
              validate: validateStandaloneSku,
            }}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="variant-info-sku">SKU (Stock Keeping Unit)</FieldLabel>
                <Input
                  id="variant-info-sku"
                  placeholder="TSHIRT-RED-L"
                  aria-invalid={fieldState.invalid}
                  {...field}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            control={control}
            name="barcode"
            rules={{
              validate: (value) => validateBarcode(value),
            }}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="variant-info-barcode">
                  Barcode / UPC / EAN (Optional)
                </FieldLabel>
                <Input
                  id="variant-info-barcode"
                  placeholder="012345678905"
                  aria-invalid={fieldState.invalid}
                  {...field}
                  value={field.value ?? ""}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        </div>
      </FieldGroup>
    </FieldSet>
  );
}
