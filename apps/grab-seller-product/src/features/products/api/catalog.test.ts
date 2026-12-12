import { describe, expect, it, vi } from "vitest";
import type { PlatformApiClient } from "@khinemyaezin/seller-contracts";
import { catalogService } from "./catalog";

describe("catalogService.searchProducts", () => {
  it("sends GET with query params and returns HAL productSummaryResponseList", async () => {
    const followLink = vi.fn().mockResolvedValue({
      _embedded: {
        productSummaryResponseList: [
          {
            productId: "prod-1",
            productName: "Classic Tee",
            status: "ACTIVE",
            slug: "classic-tee",
            categoryName: "T-Shirts",
            categoryId: "cat-1",
          },
        ],
      },
      _links: { self: { href: "/api/v1/products?page=0&size=5" } },
      page: { size: 5, totalElements: 1, totalPages: 1, number: 0 },
    });
    const api = { followLink } as unknown as PlatformApiClient;
    const link = {
      href: "/api/v1/products{?query,variantStatus,categoryId,productStatus,page,size}",
      templated: true,
    };

    const result = await catalogService.searchProducts(api, link, {
      query: "Tee",
      productStatus: "ACTIVE",
      page: 0,
      size: 5,
    });

    expect(followLink).toHaveBeenCalledWith(
      link,
      "GET",
      undefined,
      {
        query: "Tee",
        productStatus: "ACTIVE",
        page: "0",
        size: "5",
      },
      undefined,
    );
    expect(result._embedded?.productSummaryResponseList).toHaveLength(1);
    expect(result._embedded?.productSummaryResponseList?.[0]?.productId).toBe("prod-1");
  });
});
