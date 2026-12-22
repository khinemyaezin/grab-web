import { describe, expect, it } from "vitest";
import {
  buildCreateQuickListingRequest,
  buildUpdateQuickListingRequest,
  validateQuickListingPrice,
  validateQuickListingQuantity,
} from "./quick-listing-request";

describe("quick-listing-request", () => {
  it("validates strictly positive price and integer quantity", () => {
    expect(validateQuickListingPrice("0")).not.toBe(true);
    expect(validateQuickListingPrice("-5")).not.toBe(true);
    expect(validateQuickListingPrice("15000")).toBe(true);
    expect(validateQuickListingQuantity("0", false)).not.toBe(true);
    expect(validateQuickListingQuantity("0", true)).toBe(true);
    expect(validateQuickListingQuantity("1.5", true)).not.toBe(true);
    expect(validateQuickListingQuantity("2", false)).toBe(true);
  });

  it("builds canonical create-sellable-product request with auto-SKU and description fallback", () => {
    const req = buildCreateQuickListingRequest(
      {
        title: " Vintage Camera ",
        category: { id: "cat-1", name: "Cameras" },
        condition: "USED",
        conditionNote: " Clean lens ",
        status: "ACTIVE",
        priceAmount: "25000",
        quantity: "1",
        description: "   ",
        barcode: " 080442957x ",
        medias: [
          {
            id: "m1",
            storageKey: "k1",
            url: "https://cdn/1.jpg",
            contentType: "image/jpeg",
            rank: 0,
          },
        ],
      },
      {
        currencyCode: "MMK",
        homeDispatchLocationId: "loc-home",
        websiteSalesChannelId: "sc-web",
      },
      true,
    );

    expect(req.product.name).toBe("Vintage Camera");
    expect(req.product.conditionNote).toBe("Clean lens");
    expect(req.product.status).toBe("ACTIVE");
    expect(req.product.variants).toEqual([
      { sku: null, barcode: "080442957X", variations: [], manageInventory: true },
    ]);
    expect(req.pricingLines).toEqual([
      {
        sku: null,
        title: "Vintage Camera",
        currencyCode: "MMK",
        amount: 25000,
        minQuantity: 1,
        rules: [],
      },
    ]);
    expect(req.inventoryLines).toEqual([
      {
        sku: null,
        locationId: "loc-home",
        initialQuantity: 1,
        safetyStock: 0,
        reorderPoint: 0,
        reorderQuantity: 0,
      },
    ]);
    expect(req.publicationLines).toEqual([{ sku: null, salesChannelId: "sc-web" }]);
    expect(req.descriptions).toEqual([
      { name: "default", title: "Vintage Camera", description: "Clean lens" },
    ]);
  });

  it("builds canonical update-sellable-product request with atomic inventory UPSERT", () => {
    const req = buildUpdateQuickListingRequest(
      {
        productId: "prod-1",
        productVersion: 3,
        variantId: "var-1",
        sku: "SKU-1",
        status: "DRAFT",
        slug: "new-headphones",
        currencyCode: "MMK",
        inventoryItemId: "inv-1",
        homeDispatchLocationId: "loc-home",
        websiteSalesChannelId: "sc-web",
      },
      {
        title: "New Headphones",
        category: { id: "cat-2", name: "Audio" },
        condition: "NEW",
        conditionNote: "   ",
        status: "ACTIVE",
        priceAmount: "45000",
        quantity: "0",
        description: "",
        barcode: "   ",
        medias: [
          {
            id: "m1",
            storageKey: "k1",
            url: "https://cdn/1.jpg",
            contentType: "image/jpeg",
            rank: 0,
          },
        ],
      },
      true,
    );

    expect(req.productId).toBe("prod-1");
    expect(req.expectedProductVersion).toBe(3);
    expect(req.product.conditionNote).toBe("");
    expect(req.product.variantSync.intent).toBe("LEAVE_AS_IS");
    expect(req.product.variantSync.overrides[0]?.barcode).toBe("");
    expect(req.inventoryLines).toEqual([
      {
        sku: "SKU-1",
        locationId: "loc-home",
        inventoryItemId: "inv-1",
        op: "UPSERT",
        adjust: { newOnHandQuantity: 0, reason: "CORRECTION" },
      },
    ]);
    expect(req.publicationLines).toEqual([{ sku: "SKU-1", salesChannelId: "sc-web" }]);
  });
});
