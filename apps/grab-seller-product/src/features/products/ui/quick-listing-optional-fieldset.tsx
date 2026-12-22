import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Controller, useFormContext } from "react-hook-form";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@khinemyaezin/seller-ui/components/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@khinemyaezin/seller-ui/components/collapsible";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@khinemyaezin/seller-ui/components/field";
import { Input } from "@khinemyaezin/seller-ui/components/input";
import { Textarea } from "@khinemyaezin/seller-ui/components/textarea";
import { validateBarcode } from "@/features/products/lib/barcode-validation";
import type { QuickListingFormValue } from "@/features/products/types";

export type QuickListingOptionalFieldSetProps = {
  disabled?: boolean;
  defaultOpen?: boolean;
};

export function QuickListingOptionalFieldSet({
  disabled = false,
  defaultOpen = false,
}: QuickListingOptionalFieldSetProps) {
  const { control } = useFormContext<QuickListingFormValue>();
  const [open, setOpen] = useState(defaultOpen);

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle>Optional Details</CardTitle>
            <CardDescription>Add a full description or product barcode.</CardDescription>
          </div>
          <CollapsibleTrigger asChild>
            <Button type="button" variant="ghost" size="sm">
              {open ? (
                <>
                  Hide <ChevronUp className="ml-1 size-4" />
                </>
              ) : (
                <>
                  Show <ChevronDown className="ml-1 size-4" />
                </>
              )}
            </Button>
          </CollapsibleTrigger>
        </CardHeader>
        <CollapsibleContent>
          <CardContent>
            <FieldGroup>
              <Controller
                control={control}
                name="description"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="quick-list-description">
                      Description (Optional)
                    </FieldLabel>
                    <Textarea
                      id="quick-list-description"
                      disabled={disabled}
                      placeholder="Add extra details such as measurements, accessories, or purchase date."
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
                    <FieldLabel htmlFor="quick-list-barcode">
                      Barcode / UPC / EAN (Optional)
                    </FieldLabel>
                    <Input
                      id="quick-list-barcode"
                      className="max-w-sm"
                      disabled={disabled}
                      placeholder="012345678905"
                      aria-invalid={fieldState.invalid}
                      {...field}
                    />
                    <FieldDescription>
                      UPC, EAN, GTIN, or ISBN. Not required for used or handmade items.
                    </FieldDescription>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
            </FieldGroup>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}
