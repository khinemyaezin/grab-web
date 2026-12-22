import { Link } from "react-router";
import { Header } from "@khinemyaezin/seller-ui/layout/header";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { ButtonGroup } from "@khinemyaezin/seller-ui/components/button-group";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import { ArrowLeftIcon } from "lucide-react";
import ProductActionsMenu from "@/features/products/ui/product-actions-menu";
import { useProductEdit } from "./use-product-edit";
import ProductEditForm from "./product-edit-form";
import { formatLoadError } from "@/features/products/lib/error-formatter";
import type { ProductLifecycleEvent } from "@/features/products/types";

export type ProductEditViewProps = {
  productId: string;
  onLifecycleEvent?: (event: ProductLifecycleEvent) => void;
};

export default function ProductEditView({ productId, onLifecycleEvent }: ProductEditViewProps) {
  const { isLoading, isError, error, seed, actions } = useProductEdit({
    productId,
  });

  const title = seed?.product.name ? `Edit ${seed.product.name}` : "Edit Product";

  return (
    <>
      <Header title={title} description="Update your product details.">
        <ButtonGroup>
          <ButtonGroup>
            <Button type="button" variant="secondary" asChild>
              <Link to=".." className="flex gap-2 items-center">
                <ArrowLeftIcon />
              </Link>
            </Button>
          </ButtonGroup>
          {seed ? (
            <ButtonGroup>
              <ProductActionsMenu
                productId={productId}
                links={actions}
                onLifecycleEvent={onLifecycleEvent}
              />
            </ButtonGroup>
          ) : null}
        </ButtonGroup>
      </Header>
      <QueryState
        isLoading={isLoading || (!isError && !seed)}
        isError={isError && !seed}
        errorMessage={formatLoadError(error, "Product")}
      >
        {seed ? (
          <ProductEditForm
            productId={productId}
            seed={seed}
            actions={actions}
            onLifecycleEvent={onLifecycleEvent}
          />
        ) : null}
      </QueryState>
    </>
  );
}
