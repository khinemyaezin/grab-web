import { useEffect } from "react";
import { Link } from "react-router";
import { ArrowLeftIcon } from "lucide-react";
import { resolveLink, SellerApiLinks, type HateoasLink } from "@khinemyaezin/seller-api";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { ButtonGroup } from "@khinemyaezin/seller-ui/components/button-group";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import { Header } from "@khinemyaezin/seller-ui/layout/header";
import { useQuickListingDetail } from "@/features/products/api/use-quick-listing";
import { formatError } from "@/features/products/lib/error-formatter";
import type {
  ProductLifecycleEvent,
  QuickListingLifecycleEvent,
  QuickListingOutcome,
} from "@/features/products/types";
import ProductActionsMenu from "@/features/products/ui/product-actions-menu";
import { QuickListingEditForm } from "./quick-listing-edit-form";

export type QuickListingEditViewProps = {
  productId: string;
  getQuickListingLink: HateoasLink;
  updateSellableProductLink: HateoasLink;
  outcome: QuickListingOutcome | null;
  onQuickListingEvent?: (event: QuickListingLifecycleEvent) => void;
  onProductActionEvent?: (event: ProductLifecycleEvent) => void;
  onUnsupportedProduct?: () => void;
};

export function QuickListingEditView({
  productId,
  getQuickListingLink,
  updateSellableProductLink,
  outcome,
  onQuickListingEvent,
  onProductActionEvent,
  onUnsupportedProduct,
}: QuickListingEditViewProps) {
  const detailQuery = useQuickListingDetail(getQuickListingLink, productId);
  const detail = detailQuery.data;

  useEffect(() => {
    if (detail?.title) {
      onQuickListingEvent?.({ type: "titleResolved", title: detail.title });
    }
  }, [detail?.title, onQuickListingEvent]);

  useEffect(() => {
    if (!onUnsupportedProduct) {
      return;
    }
    if (detail && !detail.quickListingSupported) {
      onUnsupportedProduct();
      return;
    }
    if (!detailQuery.isError) {
      return;
    }
    const message = formatError(detailQuery.error, "");
    if (
      message.includes("not_supported") ||
      message.includes("Expected exactly one active variant")
    ) {
      onUnsupportedProduct();
    }
  }, [detail, detailQuery.error, detailQuery.isError, onUnsupportedProduct]);

  const detailUpdateLink = resolveLink(
    detail?._links,
    SellerApiLinks.workflow.updateSellableProduct,
  );
  const canUpdate = !detail?._links || Boolean(detailUpdateLink);
  const effectiveUpdateLink = detailUpdateLink ?? updateSellableProductLink;
  const headerTitle = detail?.title ? `Edit ${detail.title}` : "Edit Item";

  return (
    <>
      <Header
        title={headerTitle}
        description="Update your item details, price, and quantity."
      >
        <ButtonGroup>
          <ButtonGroup>
            <Button type="button" variant="secondary" asChild>
              <Link to=".." className="flex gap-2 items-center">
                <ArrowLeftIcon />
              </Link>
            </Button>
          </ButtonGroup>
          {detail?._links ? (
            <ButtonGroup>
              <ProductActionsMenu
                productId={productId}
                links={detail._links}
                onLifecycleEvent={onProductActionEvent}
              />
            </ButtonGroup>
          ) : null}
        </ButtonGroup>
      </Header>

      <QueryState
        isLoading={detailQuery.isLoading}
        isError={detailQuery.isError}
        errorMessage={formatError(detailQuery.error, "Failed to load listing.")}
      >
        {detail && detail.quickListingSupported ? (
          <QuickListingEditForm
            key={`${detail.productId}:${detail.productVersion}`}
            detail={detail}
            updateLink={effectiveUpdateLink}
            canUpdate={canUpdate}
            outcome={outcome}
            onLifecycleEvent={onQuickListingEvent}
          />
        ) : null}
      </QueryState>
    </>
  );
}
