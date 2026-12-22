import { useCallback, useRef } from "react";
import { useFormContext } from "react-hook-form";
import { useQueryClient } from "@tanstack/react-query";
import { runWorkflowChain, toWorkflowStepResult, type HateoasLink } from "@khinemyaezin/seller-api";
import { invalidateProductQueries } from "@/features/products/api/use-products";
import { formatError } from "@/features/products/lib/error-formatter";
import { buildUpdateQuickListingRequest } from "@/features/products/lib/quick-listing-request";
import type {
  QuickListingDetailResponse,
  QuickListingFormValue,
  QuickListingLifecycleEvent,
} from "@/features/products/types";
import { useProductMediaSync } from "@/features/products/use-product-media-sync";
import { useUpdateSellableProductCommand } from "@/features/products/use-update-sellable-product-command";
import { WorkflowTimeoutError } from "@/features/products/use-workflow-awaiter";

export type UseQuickListingUpdateSubmitOptions = {
  link: HateoasLink;
  detail: QuickListingDetailResponse;
  onLifecycleEvent?: (event: QuickListingLifecycleEvent) => void;
};

type QuickListingUpdateChainCtx = {
  productId: string;
};

export function useQuickListingUpdateSubmit({
  link,
  detail,
  onLifecycleEvent,
}: UseQuickListingUpdateSubmitOptions) {
  const queryClient = useQueryClient();
  const inFlightRef = useRef(false);
  const { getValues, setError, clearErrors } = useFormContext<QuickListingFormValue>();
  const { stage } = useProductMediaSync();
  const { execute, reset: resetCommand } = useUpdateSellableProductCommand({ link });

  const submit = useCallback(
    async (publishNow?: boolean) => {
      if (inFlightRef.current) {
        return;
      }

      const initialMedias = getValues("medias") ?? [];
      if (initialMedias.length === 0) {
        setError("medias", { type: "manual", message: "Upload at least one photo." });
        return;
      }
      clearErrors("medias");

      const shouldPublish =
        publishNow ?? (getValues("status") === "ACTIVE" || detail.status === "ACTIVE");
      inFlightRef.current = true;
      try {
        const chain = await runWorkflowChain<QuickListingUpdateChainCtx>(
          [
            {
              id: "stageMedia",
              run: async () => toWorkflowStepResult(await stage()),
              onFailure: "abort",
            },
            {
              id: "updateEntity",
              run: async () => {
                const request = buildUpdateQuickListingRequest(detail, getValues(), shouldPublish);
                const result = await execute(request);
                return { status: "ok" as const, patch: { productId: result.productId } };
              },
              onFailure: "abort",
            },
          ],
          { productId: detail.productId },
        );

        if (chain.status === "aborted") {
          const error = chain.error ?? new Error("Workflow aborted");
          if (chain.failedStepId === "updateEntity") {
            resetCommand();
          }
          if (error instanceof WorkflowTimeoutError) {
            onLifecycleEvent?.({ type: "timedOut" });
          } else {
            onLifecycleEvent?.({
              type: "failed",
              message: formatError(error, "Could not update your listing. Please try again."),
            });
          }
          throw error;
        }

        await invalidateProductQueries(queryClient, chain.ctx.productId);
        onLifecycleEvent?.({
          type: "updated",
          productId: chain.ctx.productId,
          published: shouldPublish,
          publicStorePath: detail.publicStorePath,
        });
      } finally {
        inFlightRef.current = false;
      }
    },
    [
      clearErrors,
      detail,
      execute,
      getValues,
      onLifecycleEvent,
      queryClient,
      resetCommand,
      setError,
      stage,
    ],
  );

  return { submit };
}
