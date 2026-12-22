import type { CatalogRoot } from "@/features/products/types";

export function isQuickListingOnlyCatalog(root?: CatalogRoot): boolean {
  return Boolean(root?.getQuickListingContext && !root?.generateVariationMatrix);
}

export function canQuickCreateProduct(root?: CatalogRoot): boolean {
  return Boolean(
    root?.getQuickListingContext && root?.createSellableProduct && !root?.generateVariationMatrix,
  );
}

export function canQuickEditProduct(root?: CatalogRoot): boolean {
  return Boolean(
    root?.getQuickListing && root?.updateSellableProduct && !root?.generateVariationMatrix,
  );
}
