import { toMediaGalleryItems } from "@khinemyaezin/seller-ui/components/media-gallery";
import { toReplaceMediaPayload } from "@/features/products/api/product-media";
import { normalizeBarcode } from "@/features/products/lib/barcode-validation";
import { normalizeCondition } from "@/features/products/lib/condition-validation";
import type {
  CreateSellableProductRequest,
  QuickListingContextResponse,
  QuickListingDetailResponse,
  QuickListingFormValue,
  UpdateSellableProductRequest,
} from "@/features/products/types";

export const DEFAULT_QUICK_LISTING_FORM_VALUE: QuickListingFormValue = {
  title: "",
  category: null,
  condition: "NEW",
  conditionNote: "",
  status: "ACTIVE",
  priceAmount: "",
  quantity: "1",
  description: "",
  barcode: "",
  medias: [],
};

export function validateQuickListingPrice(rawValue?: string | null): true | string {
  const trimmed = (rawValue ?? "").trim();
  if (!trimmed) {
    return "Price is required.";
  }
  const numeric = Number(trimmed);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return "Price must be greater than zero.";
  }
  return true;
}

export function validateQuickListingQuantity(
  rawValue: string | null | undefined,
  allowZero = false,
): true | string {
  const trimmed = (rawValue ?? "").trim();
  if (!trimmed) {
    return "Quantity is required.";
  }
  const numeric = Number(trimmed);
  const minimum = allowZero ? 0 : 1;
  if (!Number.isInteger(numeric) || numeric < minimum) {
    return allowZero ? "Quantity must be 0 or greater." : "Quantity must be at least 1.";
  }
  return true;
}

export function toQuickListingFormValue(detail: QuickListingDetailResponse): QuickListingFormValue {
  return {
    title: detail.title ?? "",
    category: detail.categoryId ? { id: detail.categoryId, name: detail.categoryName ?? "" } : null,
    condition: normalizeCondition(detail.condition),
    conditionNote: detail.conditionNote ?? "",
    status: detail.status ?? "DRAFT",
    priceAmount:
      detail.priceAmount !== null && detail.priceAmount !== undefined
        ? String(detail.priceAmount)
        : "",
    quantity: String(detail.quantity ?? 0),
    description: detail.description ?? "",
    barcode: detail.barcode ?? "",
    medias: toMediaGalleryItems(detail.medias),
  };
}

export function buildCreateQuickListingRequest(
  values: QuickListingFormValue,
  context: Pick<
    QuickListingContextResponse,
    "currencyCode" | "homeDispatchLocationId" | "websiteSalesChannelId"
  >,
  publishNow?: boolean,
): CreateSellableProductRequest {
  const shouldPublish = publishNow ?? values.status !== "DRAFT";
  const title = values.title.trim();
  const condition = normalizeCondition(values.condition);
  const trimmedNote = values.conditionNote.trim();
  const trimmedDescription = values.description.trim();
  const resolvedDescription = trimmedDescription || trimmedNote || title;
  const normalizedBarcode = normalizeBarcode(values.barcode);
  const amount = Number(values.priceAmount.trim());
  const quantity = Number.parseInt(values.quantity.trim(), 10);

  return {
    product: {
      name: title,
      categoryId: values.category?.id ?? "",
      condition,
      ...(trimmedNote ? { conditionNote: trimmedNote } : {}),
      status: shouldPublish ? "ACTIVE" : "DRAFT",
      variants: [
        {
          sku: null,
          ...(normalizedBarcode ? { barcode: normalizedBarcode } : {}),
          variations: [],
          manageInventory: true,
        },
      ],
    },
    variantTypes: [],
    pricingLines: [
      {
        sku: null,
        title,
        currencyCode: context.currencyCode ?? "",
        amount,
        minQuantity: 1,
        rules: [],
      },
    ],
    inventoryLines: context.homeDispatchLocationId
      ? [
          {
            sku: null,
            locationId: context.homeDispatchLocationId,
            initialQuantity: quantity,
            safetyStock: 0,
            reorderPoint: 0,
            reorderQuantity: 0,
          },
        ]
      : [],
    publicationLines:
      shouldPublish && context.websiteSalesChannelId
        ? [{ sku: null, salesChannelId: context.websiteSalesChannelId }]
        : [],
    medias: toReplaceMediaPayload(values.medias),
    descriptions: [{ name: "default", title, description: resolvedDescription }],
  };
}

export function buildUpdateQuickListingRequest(
  detail: Pick<
    QuickListingDetailResponse,
    | "productId"
    | "productVersion"
    | "variantId"
    | "sku"
    | "status"
    | "slug"
    | "currencyCode"
    | "inventoryItemId"
    | "homeDispatchLocationId"
    | "websiteSalesChannelId"
  >,
  values: QuickListingFormValue,
  publishNow?: boolean,
): UpdateSellableProductRequest {
  const shouldPublish = publishNow ?? values.status === "ACTIVE";
  const title = values.title.trim();
  const condition = normalizeCondition(values.condition);
  const trimmedNote = values.conditionNote.trim();
  const trimmedDescription = values.description.trim();
  const resolvedDescription = trimmedDescription || trimmedNote || title;
  const normalizedBarcode = normalizeBarcode(values.barcode);
  const amount = Number(values.priceAmount.trim());
  const quantity = Number.parseInt(values.quantity.trim(), 10);
  const targetStatus = shouldPublish || detail.status === "ACTIVE" ? "ACTIVE" : "DRAFT";

  return {
    productId: detail.productId,
    ...(detail.productVersion !== undefined
      ? { expectedProductVersion: detail.productVersion }
      : {}),
    product: {
      name: title,
      categoryId: values.category?.id ?? "",
      condition,
      conditionNote: trimmedNote,
      ...(detail.slug ? { slug: detail.slug } : {}),
      status: targetStatus,
      variantSync: {
        intent: "LEAVE_AS_IS",
        overrides: [
          {
            sku: detail.sku,
            barcode: normalizedBarcode,
            matrixKey: "",
            variations: [],
            manageInventory: true,
          },
        ],
        variantTypes: [],
      },
    },
    pricingLines: [
      {
        sku: detail.sku,
        variantId: detail.variantId,
        title,
        currencyCode: detail.currencyCode ?? "",
        amount,
        minQuantity: 1,
        rules: [],
      },
    ],
    inventoryLines: detail.homeDispatchLocationId
      ? [
          {
            sku: detail.sku,
            locationId: detail.homeDispatchLocationId,
            ...(detail.inventoryItemId ? { inventoryItemId: detail.inventoryItemId } : {}),
            op: "UPSERT",
            adjust: {
              newOnHandQuantity: quantity,
              reason: "CORRECTION",
            },
          },
        ]
      : [],
    publicationLines:
      targetStatus === "ACTIVE" && detail.websiteSalesChannelId
        ? [{ sku: detail.sku, salesChannelId: detail.websiteSalesChannelId }]
        : [],
    unpublishLines: [],
    medias: toReplaceMediaPayload(values.medias),
    descriptions: [{ name: "default", title, description: resolvedDescription }],
  };
}
