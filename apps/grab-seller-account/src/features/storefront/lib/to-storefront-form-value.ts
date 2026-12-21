import type { MediaGalleryItem } from "@khinemyaezin/seller-ui/components/media-gallery";
import type { StorefrontFormValues, StorefrontResponse } from "@/features/storefront/types";

function toSingleMediaItems(
  id: string,
  storageKey?: string | null,
  url?: string | null,
): MediaGalleryItem[] {
  if (!storageKey || !url) {
    return [];
  }
  return [
    {
      id,
      url,
      storageKey,
      contentType: "image/*",
      rank: 0,
      status: "done",
    },
  ];
}

export function toStorefrontFormValue(storefront: StorefrontResponse): StorefrontFormValues {
  return {
    name: storefront.name,
    slug: storefront.slug,
    bio: storefront.bio ?? "",
    logo: toSingleMediaItems(
      `${storefront.storefrontId}-logo`,
      storefront.logoStorageKey,
      storefront.logoUrl,
    ),
    banner: toSingleMediaItems(
      `${storefront.storefrontId}-banner`,
      storefront.bannerStorageKey,
      storefront.bannerUrl,
    ),
  };
}
