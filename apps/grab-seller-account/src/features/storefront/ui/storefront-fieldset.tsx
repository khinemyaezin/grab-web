import { useFormContext } from "react-hook-form";
import { Input } from "@khinemyaezin/seller-ui/components/input";
import { Textarea } from "@khinemyaezin/seller-ui/components/textarea";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@khinemyaezin/seller-ui/components/field";
import type { StorefrontFormValues } from "@/features/storefront/types";
import {
  isReservedStorefrontSlug,
  STOREFRONT_SLUG_MAX_LENGTH,
  STOREFRONT_SLUG_PATTERN,
} from "@/features/storefront/lib/to-storefront-slug";
import { STOREFRONT_BIO_MAX_LENGTH } from "@/features/storefront/lib/storefront-branding-schema";

export type StorefrontFieldsetProps = {
  onNameChange?: (name: string) => void;
  onSlugEdit?: () => void;
  disabled?: boolean;
  showBio?: boolean;
  salesChannelId?: string | null;
};

export function StorefrontFieldset({
  onNameChange,
  onSlugEdit,
  disabled,
  showBio = false,
  salesChannelId,
}: StorefrontFieldsetProps) {
  const {
    register,
    watch,
    formState: { errors },
  } = useFormContext<StorefrontFormValues>();

  const bioValue = watch("bio") ?? "";
  const slugValue = watch("slug") ?? "";

  const nameRegister = register("name", {
    required: "Store display name is required",
    validate: (value) => value.trim().length > 0 || "Store display name is required",
    maxLength: { value: 255, message: "Store display name must not exceed 255 characters" },
    onChange: (event) => onNameChange?.(event.target.value),
  });

  return (
    <FieldSet>
      <FieldLegend>Storefront profile</FieldLegend>
      <FieldDescription>
        This storefront brands your website channel. It is not the Grab marketplace. The slug is
        unique and used in public URLs.
      </FieldDescription>
      <FieldGroup>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field data-invalid={!!errors.name}>
            <FieldLabel htmlFor="name">Store display name</FieldLabel>
            <Input
              id="name"
              aria-invalid={!!errors.name}
              disabled={disabled}
              placeholder="Main Shop"
              {...nameRegister}
            />
            <FieldError errors={[errors.name]} />
          </Field>
          <Field data-invalid={!!errors.slug}>
            <FieldLabel htmlFor="slug">Store slug</FieldLabel>
            <Input
              id="slug"
              aria-invalid={!!errors.slug}
              disabled={disabled}
              placeholder="main-shop"
              {...register("slug", {
                required: "Store slug is required",
                maxLength: {
                  value: STOREFRONT_SLUG_MAX_LENGTH,
                  message: `Slug must not exceed ${STOREFRONT_SLUG_MAX_LENGTH} characters`,
                },
                pattern: {
                  value: STOREFRONT_SLUG_PATTERN,
                  message: "Slug must contain only lowercase letters, numbers, and single hyphens",
                },
                validate: (value) =>
                  !isReservedStorefrontSlug(value) || "This store slug is reserved by the platform",
                onChange: () => onSlugEdit?.(),
              })}
            />
            <FieldDescription>Public link: /s/{slugValue.trim() || "your-store"}</FieldDescription>
            <FieldError errors={[errors.slug]} />
          </Field>
        </div>

        {showBio ? (
          <Field data-invalid={!!errors.bio}>
            <div className="flex items-center justify-between">
              <FieldLabel htmlFor="bio">Short bio / about</FieldLabel>
              <span className="text-xs text-muted-foreground">
                {bioValue.length} / {STOREFRONT_BIO_MAX_LENGTH}
              </span>
            </div>
            <Textarea
              id="bio"
              aria-invalid={!!errors.bio}
              disabled={disabled}
              maxLength={STOREFRONT_BIO_MAX_LENGTH}
              placeholder="Tell shoppers what makes your store special"
              rows={3}
              {...register("bio", {
                maxLength: {
                  value: STOREFRONT_BIO_MAX_LENGTH,
                  message: `Bio must not exceed ${STOREFRONT_BIO_MAX_LENGTH} characters`,
                },
              })}
            />
            <FieldError errors={[errors.bio]} />
          </Field>
        ) : null}

        {salesChannelId ? (
          <Field>
            <FieldLabel htmlFor="salesChannelId">Website channel ID</FieldLabel>
            <Input id="salesChannelId" value={salesChannelId} disabled readOnly />
            <FieldDescription>
              Assigned when this merchant was approved. Used by public browse.
            </FieldDescription>
          </Field>
        ) : null}
      </FieldGroup>
    </FieldSet>
  );
}
