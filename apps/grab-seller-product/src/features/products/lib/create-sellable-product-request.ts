import type {
  CreateProductRequest,
  CreateSellableProductRequest,
  ProductFormValue,
} from "@/features/products/types";
import { generateSlug } from "./utils";
import { normalizeBarcode } from "./barcode-validation";
import { ProductContributions } from "@/features/products/types/catalog.request";
import { tracksInventory } from "@/features/products/ui/manage-inventory-field";
import { toReplaceMediaPayload } from "@/features/products/api/product-media";
import { toReplaceDescriptionsPayload } from "@/features/products/api/product-descriptions";

export function buildCreateProductRequest(values: ProductFormValue): CreateProductRequest {
  const hasVariations = values.variationTypes.length > 0;
  const trimmedName = values.product.name.trim();
  const explicitSlug = values.product.slug?.trim();
  const resolvedSlug = explicitSlug || generateSlug(trimmedName);
  const trimmedConditionNote = (values.product.conditionNote ?? "").trim();

  const mappedVariants = hasVariations
    ? values.product.variants.map((variant) => {
        const barcode = normalizeBarcode(variant.barcode);
        return {
          sku: variant.sku.trim(),
          ...(barcode ? { barcode } : {}),
          variations: variant.variations.map((variation) => ({
            typeId: variation.typeId,
            optionId: variation.optionId,
          })),
          manageInventory: tracksInventory(variant.manageInventory),
        };
      })
    : [
        (() => {
          const barcode = normalizeBarcode(values.product.standaloneVariant.barcode);
          return {
            sku: (values.product.standaloneVariant.sku ?? "").trim(),
            ...(barcode ? { barcode } : {}),
            variations: [],
            manageInventory: tracksInventory(values.product.standaloneVariant.manageInventory),
          };
        })(),
      ];

  return {
    product: {
      name: trimmedName,
      categoryId: values.product.category?.id || "",
      condition: values.product.condition || "NEW",
      ...(trimmedConditionNote ? { conditionNote: trimmedConditionNote } : {}),
      ...(resolvedSlug ? { slug: resolvedSlug } : {}),
      status: values.product.status,
      variants: mappedVariants,
    },
    variantTypes: values.variationTypes.map((type) => ({
      typeId: type.uuid,
      options: type.options
        .filter((option) => option.uuid !== "")
        .map((option) => ({
          optionId: option.uuid,
        })),
    })),
  };
}

export function trimLineSkus<T extends { sku?: string | null }>(lines: T[] | undefined): T[] {
  if (!lines?.length) {
    return [];
  }
  return lines.map((line) => ({
    ...line,
    sku: typeof line.sku === "string" ? line.sku.trim() : line.sku,
  }));
}

export function buildCreateSellableProductRequest(
  values: ProductFormValue,
  contributions: ProductContributions = {},
): CreateSellableProductRequest {
  return {
    ...buildCreateProductRequest(values),
    ...contributions,
    pricingLines: trimLineSkus(contributions.pricingLines),
    inventoryLines: trimLineSkus(contributions.inventoryLines),
    publicationLines: trimLineSkus(values.product.publicationLines),
    medias: toReplaceMediaPayload(values.medias ?? []),
    descriptions: toReplaceDescriptionsPayload(values.descriptions),
  };
}
