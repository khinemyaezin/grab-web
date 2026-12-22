import type {
  ProductFormValue,
  UpdateProductRequest,
  UPDATE_INTENT,
} from "@/features/products/types";
import { tracksInventory } from "@/features/products/ui/manage-inventory-field";
import { normalizeBarcode } from "./barcode-validation";

export function determineUpdateIntent({
  hasVariationTypes,
}: {
  hasVariationTypes: boolean;
}): UPDATE_INTENT {
  if (hasVariationTypes) return "FULL_SYNC";
  else return "COLLAPSE_TO_STANDALONE";
}

export function buildUpdateProductRequest(
  values: ProductFormValue,
  intent: UPDATE_INTENT,
): UpdateProductRequest {
  const trimmedName = values.product.name.trim();
  const explicitSlug = values.product.slug?.trim();
  const conditionNote = (values.product.conditionNote ?? "").trim();

  const mappedVariants: UpdateProductRequest["variantSync"]["overrides"] =
    values.variationTypes.length > 0
      ? values.product.variants.map((variant) => ({
          sku: variant.sku.trim(),
          barcode: normalizeBarcode(variant.barcode),
          matrixKey: variant.matrixKey,
          variations: variant.variations.map((v) => ({
            typeId: v.typeId,
            optionId: v.optionId,
          })),
          manageInventory: tracksInventory(variant.manageInventory),
        }))
      : [
          {
            sku: (values.product.standaloneVariant.sku ?? "").trim(),
            barcode: normalizeBarcode(values.product.standaloneVariant.barcode),
            matrixKey: "",
            variations: [],
            manageInventory: tracksInventory(values.product.standaloneVariant.manageInventory),
          },
        ];

  const types: UpdateProductRequest["variantSync"]["variantTypes"] = values.variationTypes.map(
    (type) => ({
      typeId: type.uuid,
      options: type.options
        .filter((option) => option.uuid !== "")
        .map((option) => ({
          optionId: option.uuid,
          optionName: option.name,
        })),
    }),
  );

  return {
    name: trimmedName,
    categoryId: values.product.category?.id || "",
    condition: values.product.condition || "NEW",
    conditionNote,
    ...(explicitSlug ? { slug: explicitSlug } : {}),
    status: values.product.status,

    variantSync: {
      intent: intent,
      overrides: mappedVariants,
      variantTypes: types,
    },
  };
}
