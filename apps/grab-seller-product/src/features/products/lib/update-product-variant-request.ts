import type {
  ProductVariantForm,
  UpdateProductContributions,
  UpdateProductVariantPrice,
  UpdateProductVariantRequest,
  UpdateSellableProductPricingLine,
} from "@/features/products/types";
import { tracksInventory } from "@/features/products/ui/manage-inventory-field";

export function buildUpdateProductVariantRequest(
  productId: string,
  variantId: string,
  variant: ProductVariantForm,
  contributions: UpdateProductContributions = {},
  seed?: ProductVariantForm,
): UpdateProductVariantRequest {
  const trimmedSku = variant.sku.trim();
  const manageInventory = tracksInventory(variant.manageInventory);
  const price = toVariantPrice(trimmedSku, contributions.pricingLines);
  const inventoryLines =
    manageInventory && contributions.inventoryLines?.length
      ? contributions.inventoryLines
      : undefined;

  const seedChannels = new Set(seed?.salesChannelIds ?? []);
  const nextChannels = new Set(variant.salesChannelIds ?? []);
  const publishSalesChannelIds = [...nextChannels].filter((id) => !seedChannels.has(id));
  const unpublishSalesChannelIds = [...seedChannels].filter((id) => !nextChannels.has(id));

  return {
    productId,
    variantId,
    ...(variant.productVersion !== undefined
      ? { expectedProductVersion: variant.productVersion }
      : {}),
    ...(variant.version !== undefined ? { expectedVariantVersion: variant.version } : {}),
    sku: trimmedSku,
    manageInventory,
    ...(price ? { price } : {}),
    ...(inventoryLines ? { inventoryLines } : {}),
    ...(publishSalesChannelIds.length > 0 ? { publishSalesChannelIds } : {}),
    ...(unpublishSalesChannelIds.length > 0 ? { unpublishSalesChannelIds } : {}),
  };
}

function toVariantPrice(
  sku: string,
  pricingLines: UpdateSellableProductPricingLine[] | undefined,
): UpdateProductVariantPrice | undefined {
  if (!pricingLines?.length) {
    return undefined;
  }

  const line = pricingLines.find((pricingLine) => pricingLine.sku === sku) ?? pricingLines[0];

  if (!line) {
    return undefined;
  }

  return {
    ...(line.title ? { title: line.title } : {}),
    currencyCode: line.currencyCode,
    amount: line.amount,
    ...(line.minQuantity != null ? { minQuantity: line.minQuantity } : {}),
    ...(line.maxQuantity != null ? { maxQuantity: line.maxQuantity } : {}),
    ...(line.rules?.length ? { rules: line.rules } : {}),
  };
}
