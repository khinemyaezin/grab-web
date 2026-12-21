import { z } from "zod";
import {
  isReservedStorefrontSlug,
  STOREFRONT_SLUG_MAX_LENGTH,
  STOREFRONT_SLUG_PATTERN,
} from "./to-storefront-slug";

export const STOREFRONT_BIO_MAX_LENGTH = 500;
export const STOREFRONT_MEDIA_ACCEPT = ["image/jpeg", "image/png", "image/webp"] as const;
export const STOREFRONT_LOGO_MAX_BYTES = 2 * 1024 * 1024;
export const STOREFRONT_BANNER_MAX_BYTES = 5 * 1024 * 1024;

export const storefrontBrandingSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Store display name is required")
    .max(255, "Store display name must not exceed 255 characters"),
  slug: z
    .string()
    .trim()
    .min(1, "Store slug is required")
    .max(
      STOREFRONT_SLUG_MAX_LENGTH,
      `Slug must not exceed ${STOREFRONT_SLUG_MAX_LENGTH} characters`,
    )
    .regex(
      STOREFRONT_SLUG_PATTERN,
      "Slug must contain only lowercase letters, numbers, and single hyphens",
    )
    .refine((value) => !isReservedStorefrontSlug(value), {
      message: "This store slug is reserved by the platform",
    }),
  bio: z
    .string()
    .max(STOREFRONT_BIO_MAX_LENGTH, `Bio must not exceed ${STOREFRONT_BIO_MAX_LENGTH} characters`),
});
