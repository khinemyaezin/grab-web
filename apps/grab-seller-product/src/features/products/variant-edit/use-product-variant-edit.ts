import { useMemo } from "react";
import type { GetVariantResponse, ProductVariantForm } from "@/features/products/types";
import { useProductVariantGet } from "@/features/products/api/use-products";
import { useCatalogLink } from "@/features/products/api/use-root";
import { orderVariantMediaIds } from "@/features/products/lib/variant-media";

export const DEFAULT_PRODUCT_VARIANT_FORM_VALUE: ProductVariantForm = {
  id: "",
  name: "",
  matrixKey: "",
  sku: "",
  barcode: "",
  manageInventory: false,
  variations: [],
  mediaIds: [],
  thumbnailMediaId: null,
  salesChannelIds: [],
};

export const DEFAULT_VARIANT_FORM: ProductVariantForm = DEFAULT_PRODUCT_VARIANT_FORM_VALUE;

export function getVariantName(apiData: GetVariantResponse): string {
  const variationName = apiData.variations
    ?.map((v) => v.optionName)
    .filter(Boolean)
    .join(" / ");
  return variationName || apiData.productName || "";
}

export function transformVariantToFormValue(apiData: GetVariantResponse): ProductVariantForm {
  const mediaIds = orderVariantMediaIds(apiData.mediaIds, apiData.thumbnailMediaId);
  return {
    id: apiData.variantId,
    productVersion: apiData.productVersion,
    version: apiData.version,
    name: getVariantName(apiData),
    matrixKey: apiData.matrixKey ?? "",
    sku: apiData.sku ?? "",
    barcode: apiData.barcode ?? "",
    manageInventory: apiData.manageInventory === true,
    variations: (apiData.variations ?? []).map((v) => ({
      typeId: v.typeId,
      optionId: v.optionId,
    })),
    mediaIds,
    thumbnailMediaId: apiData.thumbnailMediaId ?? mediaIds[0] ?? null,
    salesChannelIds: (apiData.publications ?? []).map((publication) => publication.salesChannelId),
  };
}

export type UseProductVariantEditProps = {
  productId: string;
  variantId: string;
};

export function useProductVariantEdit({ productId, variantId }: UseProductVariantEditProps) {
  const getVariantLink = useCatalogLink("getVariant");
  const { data, isLoading, isError, error } = useProductVariantGet(getVariantLink, {
    productId,
    variantId,
  });

  const seed = useMemo(() => (data ? transformVariantToFormValue(data) : null), [data]);

  return {
    isLoading,
    isError,
    error,
    seed,
    status: data?.status,
    actions: data?._links,
    data,
  };
}
