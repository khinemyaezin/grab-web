import { Controller, useFormContext } from "react-hook-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@khinemyaezin/seller-ui/components/card";
import { Field, FieldError } from "@khinemyaezin/seller-ui/components/field";
import {
  MediaGallery,
  MediaGalleryDropzone,
  MediaGalleryErrors,
  MediaGalleryList,
} from "@khinemyaezin/seller-ui/components/media-gallery";
import {
  PRODUCT_MEDIA_ACCEPT,
  PRODUCT_MEDIA_MAX_BYTES,
} from "@/features/products/lib/product-media";
import type { QuickListingFormValue } from "@/features/products/types";

export type QuickListingMediaFieldSetProps = {
  disabled?: boolean;
};

export function QuickListingMediaFieldSet({ disabled = false }: QuickListingMediaFieldSetProps) {
  const { control } = useFormContext<QuickListingFormValue>();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Photos</CardTitle>
        <CardDescription>
          Add at least one clear photo of your item. The first photo becomes the cover image.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Controller
          control={control}
          name="medias"
          rules={{
            validate: (items) =>
              Array.isArray(items) && items.length > 0 ? true : "Upload at least one photo.",
          }}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <MediaGallery
                value={field.value ?? []}
                onChange={field.onChange}
                accept={[...PRODUCT_MEDIA_ACCEPT]}
                maxSizeBytes={PRODUCT_MEDIA_MAX_BYTES}
                invalid={fieldState.invalid}
                disabled={disabled}
              >
                <MediaGalleryDropzone />
                <MediaGalleryList />
                <MediaGalleryErrors />
              </MediaGallery>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      </CardContent>
    </Card>
  );
}
