import { Controller, useFormContext } from "react-hook-form";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@khinemyaezin/seller-ui/components/field";
import {
  MediaGallery,
  MediaGalleryDropzone,
  MediaGalleryErrors,
  MediaGalleryList,
} from "@khinemyaezin/seller-ui/components/media-gallery";
import type { StorefrontFormValues } from "@/features/storefront/types";
import {
  STOREFRONT_BANNER_MAX_BYTES,
  STOREFRONT_LOGO_MAX_BYTES,
  STOREFRONT_MEDIA_ACCEPT,
} from "@/features/storefront/lib/storefront-branding-schema";

export type StorefrontBrandingFieldsetProps = {
  disabled?: boolean;
};

export function StorefrontBrandingFieldset({ disabled }: StorefrontBrandingFieldsetProps) {
  const { control } = useFormContext<StorefrontFormValues>();

  return (
    <FieldSet>
      <FieldLegend>Branding visuals</FieldLegend>
      <FieldDescription>
        Upload optional logo and banner images (JPEG, PNG, or WebP) displayed on your public
        storefront.
      </FieldDescription>
      <FieldGroup>
        <Controller
          control={control}
          name="logo"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel>Logo image</FieldLabel>
              <MediaGallery
                value={field.value ?? []}
                onChange={field.onChange}
                accept={[...STOREFRONT_MEDIA_ACCEPT]}
                maxSizeBytes={STOREFRONT_LOGO_MAX_BYTES}
                maxItems={1}
                multiple={false}
                invalid={fieldState.invalid}
                disabled={disabled}
                featuredLabel="Logo"
              >
                <MediaGalleryDropzone />
                <MediaGalleryList />
                <MediaGalleryErrors />
              </MediaGallery>
              <FieldDescription>Square image recommended. Max 2 MB.</FieldDescription>
              {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
            </Field>
          )}
        />
        <Controller
          control={control}
          name="banner"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel>Banner image</FieldLabel>
              <MediaGallery
                value={field.value ?? []}
                onChange={field.onChange}
                accept={[...STOREFRONT_MEDIA_ACCEPT]}
                maxSizeBytes={STOREFRONT_BANNER_MAX_BYTES}
                maxItems={1}
                multiple={false}
                invalid={fieldState.invalid}
                disabled={disabled}
                featuredLabel="Banner"
              >
                <MediaGalleryDropzone />
                <MediaGalleryList />
                <MediaGalleryErrors />
              </MediaGallery>
              <FieldDescription>Wide header image recommended. Max 5 MB.</FieldDescription>
              {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
            </Field>
          )}
        />
      </FieldGroup>
    </FieldSet>
  );
}
