import type { HateoasLink } from "@khinemyaezin/seller-api";
import type { ProductCondition, ProductStatus } from "./catalog.model";
import type { ProductMedia } from "./catalog.response";

export type StoreProvisioningReadiness = "PROVISIONING" | "READY";

export type QuickListingContextResponse = {
  provisioningReadiness: StoreProvisioningReadiness;
  currencyCode?: string | null;
  currencyScale: number;
  defaultRegionName?: string | null;
  websiteSalesChannelId?: string | null;
  storefrontSlug?: string | null;
  publicStorePath?: string | null;
  homeDispatchLocationId?: string | null;
  homeDispatchRouted: boolean;
  _links?: Record<string, HateoasLink>;
};

export type QuickListingDetailResponse = {
  quickListingSupported: boolean;
  productId: string;
  productVersion: number;
  variantId: string;
  variantVersion: number;
  sku: string;
  title: string;
  categoryId: string;
  categoryName?: string | null;
  condition: ProductCondition;
  conditionNote?: string | null;
  description?: string | null;
  barcode?: string | null;
  priceAmount?: number | string | null;
  currencyCode?: string | null;
  currencyScale: number;
  quantity: number;
  inventoryItemId?: string | null;
  homeDispatchLocationId?: string | null;
  websiteSalesChannelId?: string | null;
  status: ProductStatus;
  slug?: string | null;
  publicStorePath?: string | null;
  medias: ProductMedia[];
  _links?: Record<string, HateoasLink>;
};
