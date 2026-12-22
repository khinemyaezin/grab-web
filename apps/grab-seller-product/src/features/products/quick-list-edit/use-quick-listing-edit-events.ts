import { useCallback, useState } from "react";
import { usePlatform } from "@khinemyaezin/seller-ui";
import type {
  ProductLifecycleEvent,
  QuickListingLifecycleEvent,
  QuickListingOutcome,
} from "@/features/products/types";

export function useQuickListingEditEvents() {
  const platform = usePlatform();
  const [title, setTitle] = useState<string | undefined>();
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

  const handleQuickListingEvent = useCallback(
    (event: QuickListingLifecycleEvent) => {
      switch (event.type) {
        case "titleResolved":
          setTitle(event.title);
          break;
        case "updated":
          setOutcome({
            productId: event.productId,
            published: event.published,
            publicStorePath: event.publicStorePath,
          });
          toast("success", event.published ? "Listing updated and published" : "Changes saved");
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

  const handleProductActionEvent = useCallback(
    (event: ProductLifecycleEvent) => {
      switch (event.type) {
        case "archived":
          toast("success", "Product archived successfully");
          break;
        case "archiveFailed":
          toast("error", event.message ?? "Failed to archive product");
          break;
        case "restored":
          toast("success", "Product restored successfully");
          break;
        case "restoreFailed":
          toast("error", event.message ?? "Failed to restore product");
          break;
        case "published":
          toast("success", "Product published successfully");
          break;
        case "publishFailed":
          toast("error", event.message ?? event.name ?? "Failed to publish product");
          break;
        case "suspended":
          toast("success", "Product suspended successfully");
          break;
        case "suspendFailed":
          toast("error", event.message ?? event.name ?? "Failed to suspend product");
          break;
      }
    },
    [toast],
  );

  return {
    title,
    outcome,
    handleQuickListingEvent,
    handleProductActionEvent,
  };
}
