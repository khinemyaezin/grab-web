import { Input } from "@khinemyaezin/seller-ui/components/index";
import { Controller, useController, useFormContext, UseControllerProps } from "react-hook-form";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@khinemyaezin/seller-ui/components/field";
import { validateBarcode } from "@/features/products/lib/barcode-validation";
import { useRewritePublicationSku } from "@/features/products/lib/use-rewrite-publication-sku";
import type { ProductFormValue } from "@/features/products/types";

export default function ProductStandaloneVariantField({ ...props }: UseControllerProps) {
  const { field, fieldState } = useController(props);
  const { control } = useFormContext<ProductFormValue>();
  const rewritePublicationSku = useRewritePublicationSku();
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Field data-invalid={fieldState.invalid}>
        <FieldLabel htmlFor="input-standalone-sku">SKU (Stock Keeping Unit)</FieldLabel>
        <Input
          className="max-w-sm"
          id="input-standalone-sku"
          aria-invalid={fieldState.invalid}
          {...field}
          onChange={(event) => {
            const previous = field.value;
            field.onChange(event);
            rewritePublicationSku(previous, event.target.value);
          }}
        />
        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
      </Field>

      <Controller
        control={control}
        name="product.standaloneVariant.barcode"
        rules={{
          validate: (value) => validateBarcode(value),
        }}
        render={({ field: barcodeField, fieldState: barcodeState }) => (
          <Field data-invalid={barcodeState.invalid}>
            <FieldLabel htmlFor="input-standalone-barcode">
              Barcode / UPC / EAN (Optional)
            </FieldLabel>
            <Input
              className="max-w-sm"
              id="input-standalone-barcode"
              placeholder="012345678905"
              aria-invalid={barcodeState.invalid}
              {...barcodeField}
              value={barcodeField.value ?? ""}
            />
            <FieldDescription>UPC, EAN, GTIN, or ISBN. Shared across sellers.</FieldDescription>
            {barcodeState.invalid && <FieldError errors={[barcodeState.error]} />}
          </Field>
        )}
      />
    </div>
  );
}
