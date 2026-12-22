import { useEffect, useId, useRef } from "react";
import { usePlatform } from "@/context";

export class ContextBarValidationError extends Error {
  constructor(message = "Form validation failed") {
    super(message);
    this.name = "ContextBarValidationError";
  }
}

function isValidationFailure(error: unknown): boolean {
  return (
    error instanceof ContextBarValidationError ||
    (error instanceof Error && error.message === "Form validation failed")
  );
}

export type UseContextBarOptions = {
  dirty: boolean;
  onSave: () => void | boolean | Promise<void | boolean>;
  onDiscard?: () => void;
  groupId?: string;
  label?: string;
};

export function useContextBar({
  dirty,
  onSave,
  onDiscard,
  groupId,
  label,
}: UseContextBarOptions): void {
  const platform = usePlatform();
  const producerId = useId();
  const resolvedGroupId = groupId ?? producerId;

  const onSaveRef = useRef(onSave);
  const onDiscardRef = useRef(onDiscard);
  onSaveRef.current = onSave;
  onDiscardRef.current = onDiscard;

  const events = platform?.events;

  useEffect(() => {
    if (!events) return;

    events.setState("form:dirty:v1", {
      producerId,
      groupId: resolvedGroupId,
      payload: { dirty, label },
    });
  }, [events, producerId, resolvedGroupId, dirty, label]);

  useEffect(() => {
    if (!events) return;

    return () => {
      events.setState("form:dirty:v1", {
        producerId,
        groupId: resolvedGroupId,
        payload: { dirty: false },
      });
    };
  }, [events, producerId, resolvedGroupId]);

  useEffect(() => {
    if (!events) return;

    const unsubs = [
      events.subscribe(
        "form:save:v1",
        async (msg) => {
          if (msg.producerId === producerId) return;
          if (msg.groupId !== resolvedGroupId) return;

          try {
            const result = await onSaveRef.current();
            events.emit("form:saved:v1", {
              producerId,
              groupId: resolvedGroupId,
              status: result === false ? "aborted" : "success",
            });
          } catch (error) {
            if (isValidationFailure(error)) {
              events.emit("form:saved:v1", {
                producerId,
                groupId: resolvedGroupId,
                status: "aborted",
                error: error instanceof Error ? error.message : String(error),
              });
              return;
            }
            console.error(`[useContextBar] Save failed for group "${resolvedGroupId}":`, error);
            events.emit("form:saved:v1", {
              producerId,
              groupId: resolvedGroupId,
              status: "failed",
              error: error instanceof Error ? error.message : String(error),
            });
          }
        },
        { replay: false },
      ),
      events.subscribe(
        "form:discard:v1",
        (msg) => {
          if (msg.producerId === producerId) return;
          if (msg.groupId !== resolvedGroupId) return;

          onDiscardRef.current?.();
        },
        { replay: false },
      ),
    ];

    return () => unsubs.forEach((unsub) => unsub());
  }, [events, producerId, resolvedGroupId]);
}
