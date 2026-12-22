import type { SlotValidationErrors } from "@khinemyaezin/seller-contracts";
import type { UpdateSellableProductPublicationLine } from "./catalog.request";

export type ProductCondition = "NEW" | "USED" | "REFURBISHED";

export type Product = {
  name: string;
  slug?: string;
  condition?: ProductCondition | string;
  conditionNote?: string;
  version?: number;
  status?: ProductStatus;
  category: Category | null;
  variants: Variant[];
  standaloneVariant: Partial<Variant>;
  publicationLines?: UpdateSellableProductPublicationLine[];
};

export type Category = {
  id: string;
  name: string;
};

export type Variant = {
  name: string;
  matrixKey: string;
  sku: string;
  barcode?: string;
  id?: string;
  version?: number;
  variations: Variation[];
  manageInventory?: boolean;
  mediaIds?: string[];
  thumbnailMediaId?: string | null;
};

export type Variation = {
  typeId: string;
  optionId: string;
};

export type VariationMatrix = {
  types: VariationType[];
  variants: Variant[];
};

export type VariationOption = {
  uuid: string;
  name: string;
};

export type VariationType = {
  uuid: string;
  name: string;
  options: VariationOption[];
};

export type MatrixVariantVariation = {
  optionId: string;
  typeId: string;
};

export type CategoryListingRestriction = "OPEN" | "RESTRICTED";

export type CategoryLeaf = {
  id: string;
  name: string;
  parentId: string | null;
  active: boolean;
  listingAllowed: boolean;
  reviewRequired?: boolean;
  listingRestriction?: CategoryListingRestriction;
};

export type ProductLifecycleEvent =
  | { type: "titleResolved"; title: string }
  | { type: "productTitleResolved"; title: string }
  | { type: "created"; productId: string }
  | { type: "createMediaFailed"; productId: string; message?: string }
  | { type: "createDescriptionFailed"; productId: string; message?: string }
  | { type: "createFailed"; message?: string }
  | { type: "createTimedOut" }
  | { type: "validationFailed"; name?: string; errors?: SlotValidationErrors }
  | { type: "updated" }
  | { type: "updateMediaFailed"; message?: string }
  | { type: "updateDescriptionFailed"; message?: string }
  | { type: "updateFailed"; message?: string }
  | { type: "updateTimedOut" }
  | { type: "archived"; name?: string }
  | { type: "archiveFailed"; name?: string; message?: string }
  | { type: "restored" }
  | { type: "restoreFailed"; message?: string }
  | { type: "published"; name?: string }
  | { type: "publishFailed"; name?: string; message?: string }
  | { type: "suspended"; name?: string }
  | { type: "suspendFailed"; name?: string; message?: string }
  | { type: "deleted"; name?: string }
  | { type: "deleteFailed"; name?: string; message?: string };

export type ProductStatus = "DRAFT" | "ACTIVE" | "ARCHIVED" | "SUSPENDED";
