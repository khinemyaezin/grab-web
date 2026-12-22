import type { HalLinks, HateoasLink } from "@khinemyaezin/seller-api";
import type { MediaGalleryItem } from "@khinemyaezin/seller-ui/components/media-gallery";

export type StorefrontStatus = "DRAFT" | "ACTIVE" | "SUSPENDED" | "CLOSED";
export type StorefrontMediaType = "LOGO" | "BANNER";

export type StorefrontLifecycleEvent =
  | { type: "titleResolved"; title: string }
  | { type: "created"; storefrontId?: string; message?: string }
  | { type: "createFailed"; message?: string }
  | { type: "updated"; message?: string }
  | { type: "updateFailed"; message?: string }
  | { type: "activated"; message?: string }
  | { type: "activateFailed"; message?: string }
  | { type: "suspended"; message?: string }
  | { type: "suspendFailed"; message?: string }
  | { type: "reactivated"; message?: string }
  | { type: "reactivateFailed"; message?: string }
  | { type: "closed"; message?: string }
  | { type: "closeFailed"; message?: string }
  | { type: "linkCopied"; message?: string }
  | { type: "linkCopyFailed"; message?: string };

export type StorefrontFormValues = {
  name: string;
  slug: string;
  bio: string;
  logo: MediaGalleryItem[];
  banner: MediaGalleryItem[];
};

export type CreateStorefrontRequest = {
  name: string;
  slug: string;
};

export type UpdateStorefrontProfileRequest = {
  name: string;
  slug: string;
  bio: string | null;
  logoStorageKey: string | null;
  bannerStorageKey: string | null;
};

export type StorefrontLifecycleRequest = {
  reason: string;
};

export type CreateStorefrontMediaUploadRequest = {
  mediaType: StorefrontMediaType;
  filename: string;
  contentType: string;
  sizeBytes: number;
};

export type StorefrontMediaUploadResponse = {
  url: string;
  method: string;
  requiredHeaders?: Record<string, string>;
  storageKey: string;
  expiresAt?: string;
};

export interface StorefrontResponse {
  storefrontId: string;
  merchantId?: string;
  sellerType?: string | null;
  merchantStatus?: string | null;
  salesChannelId?: string | null;
  salesChannelName?: string | null;
  currencyCode?: string | null;
  name: string;
  slug: string;
  publicPath?: string | null;
  bio?: string | null;
  logoStorageKey?: string | null;
  logoUrl?: string | null;
  bannerStorageKey?: string | null;
  bannerUrl?: string | null;
  status: StorefrontStatus;
  defaultStorefront?: boolean;
  lifecycleReason?: string | null;
  createdAt?: string;
  updatedAt?: string;
  version?: number;
  _links?: HalLinks;
}

export interface StorefrontsResponse {
  _embedded?: {
    storefrontResponseList?: StorefrontResponse[];
  };
  _links?: Record<string, HateoasLink>;
}
