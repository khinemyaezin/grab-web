import { useCallback } from "react";
import { useNavigate, useParams } from "react-router";
import { useShellBreadcrumb } from "@khinemyaezin/seller-ui";
import { Card, CardContent } from "@khinemyaezin/seller-ui/components/card";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import { useRoot } from "@/features/products/api/use-root";
import { QuickListingEditView } from "./quick-listing-edit-view";
import { useQuickListingEditEvents } from "./use-quick-listing-edit-events";

export default function QuickListingEditPage() {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const rootQuery = useRoot();
  const getQuickListingLink = rootQuery.data?.getQuickListing;
  const updateSellableProductLink = rootQuery.data?.updateSellableProduct;
  const { title, outcome, handleQuickListingEvent, handleProductActionEvent } =
    useQuickListingEditEvents();

  useShellBreadcrumb(title);

  const handleUnsupportedProduct = useCallback(() => {
    if (!productId) {
      return;
    }
    navigate(`../${productId}`, { replace: true });
  }, [navigate, productId]);

  const canQuickEdit = Boolean(productId && getQuickListingLink && updateSellableProductLink);

  return (
    <div className="container mx-auto max-w-2xl lg:max-w-2xl p-6">
      <QueryState
        isLoading={rootQuery.isLoading}
        isError={rootQuery.isError}
        errorMessage="Failed to load catalog."
      >
        {canQuickEdit && productId && getQuickListingLink && updateSellableProductLink ? (
          <QuickListingEditView
            productId={productId}
            getQuickListingLink={getQuickListingLink}
            updateSellableProductLink={updateSellableProductLink}
            outcome={outcome}
            onQuickListingEvent={handleQuickListingEvent}
            onProductActionEvent={handleProductActionEvent}
            onUnsupportedProduct={handleUnsupportedProduct}
          />
        ) : (
          <Card>
            <CardContent>
              <p className="text-sm text-muted-foreground">This item cannot be edited.</p>
            </CardContent>
          </Card>
        )}
      </QueryState>
    </div>
  );
}
