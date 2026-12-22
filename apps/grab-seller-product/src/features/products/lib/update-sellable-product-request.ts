import type {
  ProductFormValue,
  UpdateSellableProductRequest,
  UpdateProductContributions,
  UPDATE_INTENT,
} from "@/features/products/types";
import { trimLineSkus } from "./create-sellable-product-request";
import { buildUpdateProductRequest } from "./update-product-request";

export function buildUpdateSellableProductRequest(
  productId: string,
  values: ProductFormValue,
  intent: UPDATE_INTENT,
  contributions: UpdateProductContributions = {},
): UpdateSellableProductRequest {
  const publicationLines = contributions.publicationLines
    ? trimLineSkus(contributions.publicationLines)
    : undefined;
  const unpublishLines = contributions.unpublishLines
    ? trimLineSkus(contributions.unpublishLines)
    : undefined;

  return {
    productId,
    ...(values.product.version !== undefined
      ? { expectedProductVersion: values.product.version }
      : {}),
    product: buildUpdateProductRequest(values, intent),
    ...contributions,
    pricingLines: trimLineSkus(contributions.pricingLines),
    inventoryLines: trimLineSkus(contributions.inventoryLines),
    ...(publicationLines ? { publicationLines } : {}),
    ...(unpublishLines ? { unpublishLines } : {}),
  };
}
