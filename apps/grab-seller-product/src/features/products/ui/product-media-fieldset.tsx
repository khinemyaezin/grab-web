import { Controller, useFormContext } from "react-hook-form";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldSet,
  FieldLegend,
} from "@khinemyaezin/seller-ui/components/field";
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
import type { ProductFormValue, ProductMediaFormItem } from "@/features/products/types";

export default function ProductMediaFieldSet() {
  const {
    control,
    getValues,
    setValue,
    formState: { isSubmitting },
  } = useFormContext<ProductFormValue>();

  const pruneRemovedMediaReferences = (nextMedias: ProductMediaFormItem[]) => {
    const validIds = new Set(nextMedias.map((item) => item.id));

    const variants = getValues("product.variants") ?? [];
    let variantsChanged = false;
    const prunedVariants = variants.map((variant) => {
      const currentIds = variant.mediaIds ?? [];
      const nextIds = currentIds.filter((id) => validIds.has(id));
      const nextThumb =
        variant.thumbnailMediaId && validIds.has(variant.thumbnailMediaId)
          ? variant.thumbnailMediaId
          : (nextIds[0] ?? null);
      if (
        nextIds.length !== currentIds.length ||
        nextThumb !== (variant.thumbnailMediaId ?? null)
      ) {
        variantsChanged = true;
        return { ...variant, mediaIds: nextIds, thumbnailMediaId: nextThumb };
      }
      return variant;
    });
    if (variantsChanged) {
      setValue("product.variants", prunedVariants, { shouldDirty: true });
    }

    const standalone = getValues("product.standaloneVariant");
    if (standalone) {
      const currentIds = standalone.mediaIds ?? [];
      const nextIds = currentIds.filter((id) => validIds.has(id));
      const nextThumb =
        standalone.thumbnailMediaId && validIds.has(standalone.thumbnailMediaId)
          ? standalone.thumbnailMediaId
          : (nextIds[0] ?? null);
      if (
        nextIds.length !== currentIds.length ||
        nextThumb !== (standalone.thumbnailMediaId ?? null)
      ) {
        setValue(
          "product.standaloneVariant",
          { ...standalone, mediaIds: nextIds, thumbnailMediaId: nextThumb },
          { shouldDirty: true },
        );
      }
    }
  };

  return (
    <FieldSet>
      <FieldLegend>Media</FieldLegend>
      <FieldDescription>Optional. First image is the storefront hero.</FieldDescription>
      <Controller
        control={control}
        name="medias"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <MediaGallery
              value={field.value ?? []}
              onChange={(nextValue) => {
                field.onChange(nextValue);
                if (Array.isArray(nextValue)) {
                  pruneRemovedMediaReferences(nextValue);
                }
              }}
              accept={[...PRODUCT_MEDIA_ACCEPT]}
              maxSizeBytes={PRODUCT_MEDIA_MAX_BYTES}
              invalid={fieldState.invalid}
              disabled={isSubmitting}
            >
              <MediaGalleryDropzone />
              <MediaGalleryList />
              <MediaGalleryErrors />
            </MediaGallery>
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
    </FieldSet>
  );
}
