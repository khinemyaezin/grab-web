import { useCallback, useRef } from "react";
import { useFormContext } from "react-hook-form";
import { useQueryClient } from "@tanstack/react-query";
import { runWorkflowChain, toWorkflowStepResult, type HateoasLink } from "@khinemyaezin/seller-api";
import { invalidateProductQueries } from "@/features/products/api/use-products";
import { formatError } from "@/features/products/lib/error-formatter";
import { buildCreateQuickListingRequest } from "@/features/products/lib/quick-listing-request";
import type {
  QuickListingContextResponse,
  QuickListingFormValue,
  QuickListingLifecycleEvent,
} from "@/features/products/types";
import { useCreateSellableProductCommand } from "@/features/products/use-create-sellable-product-command";
import { useProductMediaSync } from "@/features/products/use-product-media-sync";
import { WorkflowTimeoutError } from "@/features/products/use-workflow-awaiter";

export type UseQuickListingCreateSubmitOptions = {
  link: HateoasLink;
  context?: Pick<
    QuickListingContextResponse,
    "currencyCode" | "homeDispatchLocationId" | "websiteSalesChannelId"
  >;
  publicStorePath?: string | null;
  onLifecycleEvent?: (event: QuickListingLifecycleEvent) => void;
};

type QuickListingCreateChainCtx = {
  productId?: string;
};

export function useQuickListingCreateSubmit({
  link,
  context,
  publicStorePath,
  onLifecycleEvent,
}: UseQuickListingCreateSubmitOptions) {
  const queryClient = useQueryClient();
  const inFlightRef = useRef(false);
  const { getValues, setError, clearErrors } = useFormContext<QuickListingFormValue>();
  const { stage } = useProductMediaSync();
  const { execute, reset: resetCommand } = useCreateSellableProductCommand(link);

  const submit = useCallback(
    async (publishNow?: boolean) => {
      if (inFlightRef.current || !context) {
        return;
      }

      const initialMedias = getValues("medias") ?? [];
      if (initialMedias.length === 0) {
        setError("medias", { type: "manual", message: "Upload at least one photo." });
        return;
      }
      clearErrors("medias");

      const shouldPublish = publishNow ?? getValues("status") !== "DRAFT";
      inFlightRef.current = true;
      try {
        const chain = await runWorkflowChain<QuickListingCreateChainCtx>(
          [
            {
              id: "stageMedia",
              run: async () => toWorkflowStepResult(await stage()),
              onFailure: "abort",
            },
            {
              id: "createEntity",
              run: async () => {
                const request = buildCreateQuickListingRequest(getValues(), context, shouldPublish);
                const result = await execute(request);
                return { status: "ok" as const, patch: { productId: result.productId } };
              },
              onFailure: "abort",
            },
          ],
          {},
        );

        if (chain.status === "aborted") {
          const error = chain.error ?? new Error("Workflow aborted");
          if (chain.failedStepId === "createEntity") {
            resetCommand();
          }
          if (error instanceof WorkflowTimeoutError) {
            onLifecycleEvent?.({ type: "timedOut" });
          } else {
            onLifecycleEvent?.({
              type: "failed",
              message: formatError(error, "Could not save your listing. Please try again."),
            });
          }
          throw error;
        }

        const productId = chain.ctx.productId;
        if (!productId) {
          throw new Error("Missing productId");
        }

        await invalidateProductQueries(queryClient, productId);
        onLifecycleEvent?.({
          type: "created",
          productId,
          published: shouldPublish,
          publicStorePath,
        });
      } finally {
        inFlightRef.current = false;
      }
    },
    [
      clearErrors,
      context,
      execute,
      getValues,
      onLifecycleEvent,
      publicStorePath,
      queryClient,
      resetCommand,
      setError,
      stage,
    ],
  );

  return { submit };
}
