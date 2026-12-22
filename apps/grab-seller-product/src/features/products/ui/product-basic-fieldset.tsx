import { useRef } from "react";
import { Input, Textarea } from "@khinemyaezin/seller-ui/components/index";
import {
  FieldGroup,
  Field,
  FieldLabel,
  FieldError,
  FieldSet,
  FieldLegend,
  FieldDescription,
} from "@khinemyaezin/seller-ui/components/field";
import { useFormContext, Controller } from "react-hook-form";
import {
  overviewDescription,
  withOverviewDescription,
} from "@/features/products/api/product-descriptions";
import { generateSlug, SLUG_PATTERN } from "@/features/products/lib/utils";
import {
  validateCondition,
  validateConditionNote,
} from "@/features/products/lib/condition-validation";
import { ProductConditionFieldSet } from "./product-condition-fieldset";
import CategorySearch from "./category-search";
import { ProductFormValue } from "@/features/products/types";

export default function ProductBasicFieldSet() {
  const { control, getValues, setValue, trigger } = useFormContext<ProductFormValue>();
  const slugTouchedRef = useRef<boolean>(Boolean(getValues("product.slug")?.trim()));

  return (
    <FieldSet>
      <FieldLegend>Product Information</FieldLegend>
      <FieldDescription>Enter the product details and variations.</FieldDescription>
      <FieldGroup>
        <div className="grid grid-rows-1 lg:grid-cols-2 gap-4">
          <Controller
            control={control}
            name="product.name"
            rules={{
              validate: (value: string) => {
                const trimmed = (value ?? "").trim();
                if (!trimmed) {
                  return "Product name is required.";
                }
                if (trimmed.length > 255) {
                  return "Product name must be at most 255 characters.";
                }
                return true;
              },
            }}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="prod-info-name">Title</FieldLabel>
                <Input
                  id="prod-info-name"
                  placeholder="T-shirt"
                  aria-invalid={fieldState.invalid}
                  {...field}
                  onChange={(event) => {
                    field.onChange(event);
                    if (!slugTouchedRef.current) {
                      setValue("product.slug", generateSlug(event.target.value), {
                        shouldDirty: false,
                      });
                    }
                  }}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            control={control}
            name="product.category"
            rules={{
              validate: (value: { id: string } | null) =>
                value?.id ? true : "Category is required.",
            }}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="category-search">Category</FieldLabel>
                <CategorySearch
                  value={field.value?.name || ""}
                  onChange={field.onChange}
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        </div>
        <Controller
          control={control}
          name="product.condition"
          rules={{
            validate: (value) => validateCondition(value),
          }}
          render={({ field: conditionField, fieldState: conditionState }) => (
            <Controller
              control={control}
              name="product.conditionNote"
              rules={{
                validate: (value) => validateConditionNote(value, getValues("product.condition")),
              }}
              render={({ field: noteField, fieldState: noteState }) => (
                <ProductConditionFieldSet
                  condition={conditionField.value}
                  conditionNote={noteField.value}
                  onConditionChange={(nextCondition) => {
                    conditionField.onChange(nextCondition);
                    void trigger("product.conditionNote");
                  }}
                  onConditionNoteChange={(nextNote) => noteField.onChange(nextNote)}
                  onConditionNoteBlur={noteField.onBlur}
                  conditionError={conditionState.error}
                  conditionNoteError={noteState.error}
                />
              )}
            />
          )}
        />
        <Controller
          control={control}
          name="product.slug"
          rules={{
            validate: (value?: string) => {
              const trimmed = (value ?? "").trim();
              if (!trimmed) {
                return true;
              }
              if (trimmed.length > 255) {
                return "URL slug must be at most 255 characters.";
              }
              if (!SLUG_PATTERN.test(trimmed)) {
                return "URL slug may contain only lowercase letters, numbers, and hyphens.";
              }
              return true;
            },
          }}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="prod-info-slug">URL Slug</FieldLabel>
              <Input
                id="prod-info-slug"
                placeholder="t-shirt"
                aria-invalid={fieldState.invalid}
                {...field}
                value={field.value ?? ""}
                onChange={(event) => {
                  slugTouchedRef.current = event.target.value.trim().length > 0;
                  field.onChange(event);
                }}
              />
              <FieldDescription>
                Leave blank to auto-generate from the title. Unique per store.
              </FieldDescription>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          control={control}
          name="descriptions"
          rules={{
            validate: (value) => {
              const status = getValues("product.status");
              if (status === "ACTIVE" && !overviewDescription(value).trim()) {
                return "Description is required to publish a product.";
              }
              return true;
            },
          }}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="prod-info-description">Description</FieldLabel>
              <Textarea
                id="prod-info-description"
                placeholder="Describe the product for customers."
                aria-invalid={fieldState.invalid}
                value={overviewDescription(field.value)}
                onChange={(event) =>
                  field.onChange(withOverviewDescription(field.value, event.target.value))
                }
                onBlur={field.onBlur}
                name={field.name}
                ref={field.ref}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      </FieldGroup>
    </FieldSet>
  );
}
