import { useCallback, useRef, useState } from "react";
import { useFormContext } from "react-hook-form";
import { runWorkflowChain, type HateoasLink } from "@khinemyaezin/seller-api";
import { useApi } from "@khinemyaezin/seller-ui";
import type {
  MediaGalleryItem,
  MediaGalleryItemStatus,
} from "@khinemyaezin/seller-ui/components/media-gallery";
import type { StorefrontFormValues, StorefrontLifecycleEvent } from "@/features/storefront/types";
import { stageStorefrontMedia } from "@/features/storefront/api/storefront-media";
import { buildUpdateStorefrontProfileRequest } from "@/features/storefront/lib/update-storefront-profile-request";
import {
  isSlugConflictError,
  problemDetailMessage,
} from "@/features/storefront/lib/problem-detail";
import { useUpdateStorefrontCommand } from "./use-storefront-update-command";

export type UseStorefrontUpdateSubmitProps = {
  updateLink?: HateoasLink;
  mediaUploadLink?: HateoasLink;
  onLifecycleEvent?: (event: StorefrontLifecycleEvent) => void;
};

type StorefrontUpdateChainCtx = {
  stagedLogoKey?: string | null;
  stagedBannerKey?: string | null;
};

function patchMediaItem(
  items: MediaGalleryItem[],
  id: string,
  patch: Partial<MediaGalleryItem>,
): MediaGalleryItem[] {
  return items.map((item) => (item.id === id ? { ...item, ...patch } : item));
}

export function useStorefrontUpdateSubmit({
  updateLink,
  mediaUploadLink,
  onLifecycleEvent,
}: UseStorefrontUpdateSubmitProps) {
  const api = useApi();
  const { getValues, setValue, setError } = useFormContext<StorefrontFormValues>();
  const command = useUpdateStorefrontCommand({ link: updateLink });
  const inFlightRef = useRef(false);
  const [isStaging, setIsStaging] = useState(false);

  const updateMediaStatus = useCallback(
    (field: "logo" | "banner", id: string, status: MediaGalleryItemStatus, error?: string) => {
      setValue(field, patchMediaItem(getValues(field), id, { status, error }));
    },
    [getValues, setValue],
  );

  const markMediaStaged = useCallback(
    (field: "logo" | "banner", id: string, storageKey: string) => {
      setValue(
        field,
        patchMediaItem(getValues(field), id, {
          storageKey,
          file: undefined,
          status: "done",
          error: undefined,
        }),
      );
    },
    [getValues, setValue],
  );

  const submit = useCallback(async () => {
    if (!updateLink || inFlightRef.current) return;
    inFlightRef.current = true;
    const values = getValues();

    try {
      const chain = await runWorkflowChain<StorefrontUpdateChainCtx>(
        [
          {
            id: "stageLogo",
            run: async () => {
              if (!values.logo.some((item) => Boolean(item.file))) {
                return { status: "skipped" };
              }
              if (!mediaUploadLink) {
                return {
                  status: "failed",
                  error: new Error("Media upload permission is not available"),
                };
              }
              setIsStaging(true);
              try {
                const stagedLogoKey = await stageStorefrontMedia({
                  api,
                  mediaType: "LOGO",
                  items: values.logo,
                  uploadLink: mediaUploadLink,
                  onItemStatus: (id, status, error) => updateMediaStatus("logo", id, status, error),
                  onStaged: (id, storageKey) => markMediaStaged("logo", id, storageKey),
                });
                return { status: "ok", patch: { stagedLogoKey } };
              } finally {
                setIsStaging(false);
              }
            },
          },
          {
            id: "stageBanner",
            run: async () => {
              if (!values.banner.some((item) => Boolean(item.file))) {
                return { status: "skipped" };
              }
              if (!mediaUploadLink) {
                return {
                  status: "failed",
                  error: new Error("Media upload permission is not available"),
                };
              }
              setIsStaging(true);
              try {
                const stagedBannerKey = await stageStorefrontMedia({
                  api,
                  mediaType: "BANNER",
                  items: values.banner,
                  uploadLink: mediaUploadLink,
                  onItemStatus: (id, status, error) =>
                    updateMediaStatus("banner", id, status, error),
                  onStaged: (id, storageKey) => markMediaStaged("banner", id, storageKey),
                });
                return { status: "ok", patch: { stagedBannerKey } };
              } finally {
                setIsStaging(false);
              }
            },
          },
          {
            id: "updateStorefront",
            run: async (ctx) => {
              const payload = buildUpdateStorefrontProfileRequest(
                getValues(),
                ctx.stagedLogoKey,
                ctx.stagedBannerKey,
              );
              await command.execute(payload);
              return { status: "ok" };
            },
          },
        ],
        {},
      );

      if (chain.status !== "completed") {
        throw chain.error ?? new Error("Failed to update storefront");
      }

      onLifecycleEvent?.({ type: "updated" });
    } catch (error) {
      const message = problemDetailMessage(error, "Failed to update storefront");
      if (isSlugConflictError(error)) {
        setError("slug", { type: "server", message });
      }
      onLifecycleEvent?.({ type: "updateFailed", message });
      throw error;
    } finally {
      inFlightRef.current = false;
    }
  }, [
    api,
    command,
    getValues,
    markMediaStaged,
    mediaUploadLink,
    onLifecycleEvent,
    setError,
    updateLink,
    updateMediaStatus,
  ]);

  return {
    submit,
    isPending: isStaging || command.isPending,
    isSuccess: command.isSuccess,
  };
}
