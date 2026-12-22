import type { ProductFormValue } from "@/features/products/types";

export const DEFAULT_PRODUCT_FORM_VALUE: ProductFormValue = {
  product: {
    name: "",
    slug: "",
    condition: "NEW",
    conditionNote: "",
    category: null,
    status: "DRAFT",
    variants: [],
    standaloneVariant: {
      sku: "",
      barcode: "",
      manageInventory: false,
      mediaIds: [],
      thumbnailMediaId: null,
    },
    publicationLines: [],
  },
  variationTypes: [],
  medias: [],
  descriptions: [],
};
