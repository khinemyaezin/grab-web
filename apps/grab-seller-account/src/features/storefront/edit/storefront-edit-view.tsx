import { useEffect } from "react";
import { Link } from "react-router";
import { ArrowLeftIcon } from "lucide-react";
import { Header } from "@khinemyaezin/seller-ui/layout/header";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import { resolveLink, SellerApiLinks } from "@khinemyaezin/seller-api";
import { useMerchantAggregateLink } from "@/features/merchant/api/use-root";
import { useStorefront } from "@/features/storefront/api/use-storefronts";
import type { StorefrontLifecycleEvent } from "@/features/storefront/types";
import { StorefrontEditForm } from "./storefront-edit-form";
import { StorefrontLifecycleActions } from "./storefront-lifecycle-actions";
import { StorefrontOverviewCard } from "./storefront-overview-card";

export type StorefrontEditViewProps = {
  storefrontId: string;
  onLifecycleEvent?: (event: StorefrontLifecycleEvent) => void;
};

export function StorefrontEditView({ storefrontId, onLifecycleEvent }: StorefrontEditViewProps) {
  const getStorefrontLink = useMerchantAggregateLink("getStorefront");
  const { data: storefront, isLoading, isError } = useStorefront(getStorefrontLink, storefrontId);

  const updateLink = resolveLink(storefront?._links, SellerApiLinks.storefront.updateStorefront);
  const mediaUploadLink = resolveLink(
    storefront?._links,
    SellerApiLinks.storefront.createStorefrontMediaUpload,
  );

  useEffect(() => {
    if (storefront?.name) {
      onLifecycleEvent?.({ type: "titleResolved", title: storefront.name });
    }
  }, [storefront?.name, onLifecycleEvent]);

  return (
    <>
      <Header
        title={storefront?.name ?? "Storefront Settings"}
        description="Customize your brand, share your public store link, and control availability."
      >
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="secondary" size="sm" asChild>
            <Link to=".." className="flex items-center gap-2">
              <ArrowLeftIcon className="size-4" />
            </Link>
          </Button>
          {storefront ? (
            <StorefrontLifecycleActions
              links={storefront._links}
              onLifecycleEvent={onLifecycleEvent}
            />
          ) : null}
        </div>
      </Header>
      <QueryState
        isLoading={isLoading || !storefront}
        isError={isError && !storefront}
        errorMessage="Failed to load storefront."
      >
        {storefront ? (
          <div className="space-y-4">
            <StorefrontOverviewCard storefront={storefront} onLifecycleEvent={onLifecycleEvent} />
            <StorefrontEditForm
              seed={storefront}
              updateLink={updateLink}
              mediaUploadLink={mediaUploadLink}
              onLifecycleEvent={onLifecycleEvent}
            />
          </div>
        ) : null}
      </QueryState>
    </>
  );
}
