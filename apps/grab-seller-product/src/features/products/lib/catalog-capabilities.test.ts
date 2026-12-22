import { describe, expect, it } from "vitest";
import {
  canQuickCreateProduct,
  canQuickEditProduct,
  isQuickListingOnlyCatalog,
} from "./catalog-capabilities";

describe("catalog-capabilities", () => {
  it("detects quick-listing-only catalogs when quick listing context exists without variation matrix", () => {
    expect(
      isQuickListingOnlyCatalog({
        getQuickListingContext: { href: "/catalog/quick-listing-context" },
      }),
    ).toBe(true);

    expect(
      isQuickListingOnlyCatalog({
        getQuickListingContext: { href: "/catalog/quick-listing-context" },
        generateVariationMatrix: { href: "/catalog/variation-matrix" },
      }),
    ).toBe(false);

    expect(isQuickListingOnlyCatalog(undefined)).toBe(false);
  });

  it("requires context and create-sellable-product links without variation matrix for quick create", () => {
    expect(
      canQuickCreateProduct({
        getQuickListingContext: { href: "/catalog/quick-listing-context" },
        createSellableProduct: { href: "/workflows/create-sellable-product" },
      }),
    ).toBe(true);

    expect(
      canQuickCreateProduct({
        getQuickListingContext: { href: "/catalog/quick-listing-context" },
      }),
    ).toBe(false);

    expect(
      canQuickCreateProduct({
        getQuickListingContext: { href: "/catalog/quick-listing-context" },
        createSellableProduct: { href: "/workflows/create-sellable-product" },
        generateVariationMatrix: { href: "/catalog/variation-matrix" },
      }),
    ).toBe(false);
  });

  it("requires quick-listing detail and update-sellable-product links without variation matrix for quick edit", () => {
    expect(
      canQuickEditProduct({
        getQuickListing: { href: "/catalog/products/{productId}/quick-listing", templated: true },
        updateSellableProduct: { href: "/workflows/update-sellable-product" },
      }),
    ).toBe(true);

    expect(
      canQuickEditProduct({
        getQuickListing: { href: "/catalog/products/{productId}/quick-listing", templated: true },
        updateSellableProduct: { href: "/workflows/update-sellable-product" },
        generateVariationMatrix: { href: "/catalog/variation-matrix" },
      }),
    ).toBe(false);
  });
});
