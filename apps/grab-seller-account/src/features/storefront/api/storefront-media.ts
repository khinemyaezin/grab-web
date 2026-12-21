import {
  DEFAULT_MEDIA_UPLOAD_ATTEMPTS,
  putPresignedObject,
  stageMediaDrafts,
  type HateoasLink,
} from "@khinemyaezin/seller-api";
import type { PlatformApiClient } from "@khinemyaezin/seller-contracts";
import type {
  MediaGalleryItem,
  MediaGalleryItemStatus,
} from "@khinemyaezin/seller-ui/components/media-gallery";
import type { StorefrontMediaType } from "@/features/storefront/types";
import { storefrontService } from "./storefront";

export type StageStorefrontMediaOptions = {
  api: PlatformApiClient;
  mediaType: StorefrontMediaType;
  items: MediaGalleryItem[];
  uploadLink: HateoasLink;
  onItemStatus?: (id: string, status: MediaGalleryItemStatus, error?: string) => void;
  onStaged?: (id: string, storageKey: string) => void;
};

export async function stageStorefrontMedia({
  api,
  mediaType,
  items,
  uploadLink,
  onItemStatus,
  onStaged,
}: StageStorefrontMediaOptions): Promise<string | null | undefined> {
  if (items.length === 0) {
    return null;
  }
  const current = items[0];
  if (!current.file) {
    return current.storageKey ?? null;
  }
  const stagedMap = await stageMediaDrafts({
    items,
    authorizer: (metadata) =>
      storefrontService.createMediaUpload(api, uploadLink, {
        mediaType,
        filename: metadata.filename,
        contentType: metadata.contentType,
        sizeBytes: metadata.sizeBytes,
      }),
    uploader: putPresignedObject,
    maxAttempts: DEFAULT_MEDIA_UPLOAD_ATTEMPTS,
    onItemStatus,
    onStaged,
  });
  return stagedMap.get(current.id) ?? current.storageKey ?? null;
}
