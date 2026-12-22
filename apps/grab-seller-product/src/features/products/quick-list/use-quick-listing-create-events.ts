import { useCallback, useState } from "react";
import { usePlatform } from "@khinemyaezin/seller-ui";
import type { QuickListingLifecycleEvent, QuickListingOutcome } from "@/features/products/types";

export function useQuickListingCreateEvents() {
  const platform = usePlatform();
  const [outcome, setOutcome] = useState<QuickListingOutcome | null>(null);

  const toast = useCallback(
    (type: "success" | "error" | "info", message: string) => {
      platform?.events.emit("shell:toast:v1", {
        type,
        message,
        position: "top-center",
      });
    },
    [platform?.events],
  );

  const handleEvent = useCallback(
    (event: QuickListingLifecycleEvent) => {
      switch (event.type) {
        case "created":
          setOutcome({
            productId: event.productId,
            published: event.published,
            publicStorePath: event.publicStorePath,
          });
          toast("success", event.published ? "Item published to your store" : "Draft saved");
          break;
        case "timedOut":
          toast("info", "Your listing is still processing. Check your products list shortly.");
          break;
        case "failed":
          toast("error", event.message);
          break;
      }
    },
    [toast],
  );

  return { outcome, setOutcome, handleEvent };
}
