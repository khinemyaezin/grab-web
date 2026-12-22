export type QuickListingOutcome = {
  productId: string;
  published: boolean;
  publicStorePath?: string | null;
};

export type QuickListingLifecycleEvent =
  | { type: "titleResolved"; title: string }
  | { type: "created"; productId: string; published: boolean; publicStorePath?: string | null }
  | { type: "updated"; productId: string; published: boolean; publicStorePath?: string | null }
  | { type: "failed"; message: string }
  | { type: "timedOut" };
