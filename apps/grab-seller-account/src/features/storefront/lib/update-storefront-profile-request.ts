import type {
  StorefrontFormValues,
  UpdateStorefrontProfileRequest,
} from "@/features/storefront/types";

export function buildUpdateStorefrontProfileRequest(
  values: StorefrontFormValues,
  stagedLogoKey?: string | null,
  stagedBannerKey?: string | null,
): UpdateStorefrontProfileRequest {
  const trimmedBio = values.bio.trim();
  const logoKey =
    stagedLogoKey !== undefined ? stagedLogoKey : (values.logo[0]?.storageKey ?? null);
  const bannerKey =
    stagedBannerKey !== undefined ? stagedBannerKey : (values.banner[0]?.storageKey ?? null);

  return {
    name: values.name.trim(),
    slug: values.slug.trim().toLowerCase(),
    bio: trimmedBio.length > 0 ? trimmedBio : null,
    logoStorageKey: logoKey,
    bannerStorageKey: bannerKey,
  };
}
