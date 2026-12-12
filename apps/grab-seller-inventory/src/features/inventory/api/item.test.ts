import { describe, expect, it, vi } from "vitest";
import type { PlatformApiClient } from "@khinemyaezin/seller-contracts";
import { itemService } from "./item";

describe("itemService.searchItems", () => {
  it("sends GET with query params and returns HAL inventoryItemResponseList", async () => {
    const followLink = vi.fn().mockResolvedValue({
      _embedded: {
        inventoryItemResponseList: [
          {
            id: "item-1",
            sku: "SKU-1",
            merchantId: "m-1",
            productVariantId: "var-1",
            productName: "Classic Tee",
            locationId: "loc-1",
            locationCode: "WH-01",
            locationName: "Main Warehouse",
            onHand: 10,
            reserved: 0,
            inTransit: 0,
            damaged: 0,
            available: 10,
            status: "ACTIVE",
            safetyStock: 2,
            reorderPoint: 3,
            reorderQuantity: 5,
            maxStock: null,
            _links: {},
          },
        ],
      },
      _links: { self: { href: "/api/v1/inventory/items?page=0&size=100" } },
      page: { size: 100, totalElements: 1, totalPages: 1, number: 0 },
    });
    const api = { followLink } as unknown as PlatformApiClient;
    const link = {
      href: "/api/v1/inventory/items{?sku,locationId,status,variantId,page,size}",
      templated: true,
    };

    const result = await itemService.searchItems(api, link, {
      variantId: "var-1",
      page: 0,
      size: 100,
    });

    expect(followLink).toHaveBeenCalledWith(link, "GET", undefined, {
      variantId: "var-1",
      page: "0",
      size: "100",
    });
    expect(result._embedded?.inventoryItemResponseList).toHaveLength(1);
    expect(result._embedded?.inventoryItemResponseList?.[0]?.id).toBe("item-1");
  });
});
