import type { ProductCondition, ProductStatus } from "./catalog.model";
import type { ProductMediaFormItem } from "./catalog.form";

export type QuickListingFormValue = {
  title: string;
  category: { id: string; name: string } | null;
  condition: ProductCondition;
  conditionNote: string;
  status: ProductStatus;
  priceAmount: string;
  quantity: string;
  description: string;
  barcode: string;
  medias: ProductMediaFormItem[];
};
