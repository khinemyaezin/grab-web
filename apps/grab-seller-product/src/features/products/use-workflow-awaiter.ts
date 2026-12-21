import { useCallback, useEffect, useRef } from "react";
import { usePlatform } from "@khinemyaezin/seller-ui";
import { resolveLink, SellerApiLinks, type HateoasLink } from "@khinemyaezin/seller-api";
import type { WorkflowUpdatedV1 } from "@khinemyaezin/seller-contracts";
import {
  DEFAULT_WORKFLOW_TIMEOUT_MS,
  TERMINAL_WORKFLOW_STATUSES,
} from "@/features/products/lib/create-sellable-product-workflow";

export type { WorkflowUpdatedV1 };

export class WorkflowTimeoutError extends Error {
  constructor(message: string = "Workflow timed out") {
    super(message);
    this.name = "WorkflowTimeoutError";
  }
}

export type UseWorkflowAwaiterOptions = {
  workflowName: string;
  timeoutMs?: number;
};

const WORKFLOW_POLL_INTERVAL_MS = 1_500;

export type WorkflowResponseLike = {
  workflowId?: string;
  status?: string;
  errorMessage?: string | null;
  _links?: Record<string, HateoasLink>;
};

function resolveWorkflowPollLink(
  links: Record<string, HateoasLink> | undefined,
): HateoasLink | undefined {
  return (
    resolveLink(links, SellerApiLinks.workflow.getCreateSellableProduct) ??
    resolveLink(links, SellerApiLinks.workflow.getUpdateSellableProduct) ??
    resolveLink(links, SellerApiLinks.workflow.getUpdateProductVariant) ??
    resolveLink(links, SellerApiLinks.discovery.self)
  );
}

export type AwaitWorkflowTrigger<T extends WorkflowResponseLike> = (
  idempotencyKey: string,
) => Promise<T>;

export type AwaitWorkflowResult<T extends WorkflowResponseLike = WorkflowResponseLike> = {
  response?: T;
  event?: WorkflowUpdatedV1;
};

export function useWorkflowAwaiter({
  workflowName,
  timeoutMs = DEFAULT_WORKFLOW_TIMEOUT_MS,
}: UseWorkflowAwaiterOptions) {
  const platform = usePlatform();
  const waiterCancelRef = useRef<(() => void) | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      waiterCancelRef.current?.();
      waiterCancelRef.current = null;
    };
  }, []);

  const awaitWorkflow = useCallback(
    async function awaitWorkflow<T extends WorkflowResponseLike = WorkflowResponseLike>(
      trigger: AwaitWorkflowTrigger<T>,
    ): Promise<AwaitWorkflowResult<T>> {
      const events = platform?.events;
      if (!events) {
        throw new Error("Platform events unavailable");
      }

      const idempotencyKey = crypto.randomUUID();
      let timer: number | undefined;
      let pollTimer: number | undefined;
      let unsubscribe: (() => void) | undefined;
      let matchedEvent: WorkflowUpdatedV1 | null = null;
      let settled = false;
      let resolveWaiter: ((result: AwaitWorkflowResult<T>) => void) | null = null;
      let rejectWaiter: ((err: unknown) => void) | null = null;

      const cleanup = () => {
        if (timer !== undefined) {
          window.clearTimeout(timer);
          timer = undefined;
        }
        if (pollTimer !== undefined) {
          window.clearInterval(pollTimer);
          pollTimer = undefined;
        }
        unsubscribe?.();
        waiterCancelRef.current = null;
      };

      const matches = (payload: WorkflowUpdatedV1) =>
        payload.workflowName === workflowName &&
        payload.idempotencyKey === idempotencyKey &&
        TERMINAL_WORKFLOW_STATUSES.has(payload.status);

      const settleResult = (result: AwaitWorkflowResult<T>) => {
        if (settled) {
          return;
        }
        settled = true;
        cleanup();
        resolveWaiter?.(result);
      };

      const settleError = (error: unknown) => {
        if (settled) {
          return;
        }
        settled = true;
        cleanup();
        rejectWaiter?.(error);
      };

      const eventPromise = new Promise<AwaitWorkflowResult<T>>((resolve, reject) => {
        resolveWaiter = resolve;
        rejectWaiter = reject;
      });
      void eventPromise.catch(() => {
        // Prevent unhandled rejection when HTTP completes before the waiter is awaited.
      });

      unsubscribe = events.subscribe(
        "workflow:updated:v1",
        (payload) => {
          if (!matches(payload)) {
            return;
          }
          matchedEvent = payload;
          if (payload.status === "COMPLETED") {
            settleResult({ event: payload });
          } else {
            settleError(new Error(payload.errorMessage || "Workflow execution failed"));
          }
        },
        { replay: false },
      );

      timer = window.setTimeout(() => {
        settleError(new WorkflowTimeoutError("Workflow timed out"));
      }, timeoutMs);

      waiterCancelRef.current = () => {
        settleError(new Error("Workflow wait cancelled"));
      };

      try {
        const response = await trigger(idempotencyKey);

        if (!response?.workflowId) {
          cleanup();
          throw new Error("No workflow ID received");
        }

        if (response.status === "COMPLETED") {
          cleanup();
          return {
            response,
            event: matchedEvent ?? undefined,
          };
        }

        if (response.status && TERMINAL_WORKFLOW_STATUSES.has(response.status)) {
          cleanup();
          throw new Error(response.errorMessage || "Workflow execution failed");
        }

        const api = platform?.api;
        const pollLink = resolveWorkflowPollLink(response._links);
        if (api && pollLink) {
          let polling = false;
          pollTimer = window.setInterval(() => {
            if (settled || polling || !mountedRef.current) {
              return;
            }
            polling = true;
            void api
              .followLink<T>(pollLink, "GET")
              .then((polled) => {
                if (!polled?.status || !TERMINAL_WORKFLOW_STATUSES.has(polled.status)) {
                  return;
                }
                if (polled.status === "COMPLETED") {
                  settleResult({ response: polled, event: matchedEvent ?? undefined });
                } else {
                  settleError(new Error(polled.errorMessage || "Workflow execution failed"));
                }
              })
              .catch(() => {
                // Keep waiting for SSE or next poll interval.
              })
              .finally(() => {
                polling = false;
              });
          }, WORKFLOW_POLL_INTERVAL_MS);
        }

        const result = await eventPromise;
        return {
          response: result.response ?? response,
          event: result.event,
        };
      } catch (error) {
        cleanup();
        throw error;
      }
    },
    [platform?.api, platform?.events, timeoutMs, workflowName],
  );

  return {
    awaitWorkflow,
  };
}
