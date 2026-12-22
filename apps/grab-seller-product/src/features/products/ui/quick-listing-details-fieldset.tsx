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
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@khinemyaezin/seller-ui/components/field";
import { Input } from "@khinemyaezin/seller-ui/components/input";
import {
  validateCondition,
  validateConditionNote,
} from "@/features/products/lib/condition-validation";
import type { QuickListingFormValue } from "@/features/products/types";
import CategorySearch from "./category-search";
import { ProductConditionFieldSet } from "./product-condition-fieldset";

export type QuickListingDetailsFieldSetProps = {
  disabled?: boolean;
};

export function QuickListingDetailsFieldSet({
  disabled = false,
}: QuickListingDetailsFieldSetProps) {
  const { control, getValues, trigger } = useFormContext<QuickListingFormValue>();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Item Details</CardTitle>
        <CardDescription>Tell buyers what you are selling and its condition.</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <Controller
            control={control}
            name="title"
            rules={{
              validate: (value) => {
                const trimmed = (value ?? "").trim();
                if (!trimmed) {
                  return "Title is required.";
                }
                if (trimmed.length > 255) {
                  return "Title must be at most 255 characters.";
                }
                return true;
              },
            }}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="quick-list-title">Title</FieldLabel>
                <Input
                  id="quick-list-title"
                  placeholder="e.g. Sony WH-1000XM4 Headphones"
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
            name="category"
            rules={{
              validate: (value) => (value?.id ? true : "Select an eligible category."),
            }}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="quick-list-category">Category</FieldLabel>
                <CategorySearch
                  id="quick-list-category"
                  value={field.value?.name ?? ""}
                  onChange={field.onChange}
                  c2cOnly
                  allowEmptySearch
                  disabled={disabled}
                  aria-invalid={fieldState.invalid}
                />
                <FieldDescription>
                  Only categories approved for individual sellers are shown.
                </FieldDescription>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />

          <Controller
            control={control}
            name="condition"
            rules={{
              validate: (value) => validateCondition(value),
            }}
            render={({ field: conditionField, fieldState: conditionState }) => (
              <Controller
                control={control}
                name="conditionNote"
                rules={{
                  validate: (value) => validateConditionNote(value, getValues("condition")),
                }}
                render={({ field: noteField, fieldState: noteState }) => (
                  <ProductConditionFieldSet
                    idPrefix="quick-list"
                    condition={conditionField.value}
                    conditionNote={noteField.value}
                    disabled={disabled}
                    onConditionChange={(nextCondition) => {
                      conditionField.onChange(nextCondition);
                      void trigger("conditionNote");
                    }}
                    onConditionNoteChange={noteField.onChange}
                    onConditionNoteBlur={noteField.onBlur}
                    conditionError={conditionState.error}
                    conditionNoteError={noteState.error}
                  />
                )}
              />
            )}
          />
        </FieldGroup>
      </CardContent>
    </Card>
  );
}
