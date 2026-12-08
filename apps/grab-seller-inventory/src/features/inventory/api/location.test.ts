import { describe, expect, it, vi } from "vitest";
import type { PlatformApiClient } from "@khinemyaezin/seller-contracts";
import { locationService } from "./location";

describe("locationService.searchLocations", () => {
  it("sends GET with query params and normalizes HAL facilityLocationResponseList", async () => {
    const followLink = vi.fn().mockResolvedValue({
      _embedded: {
        facilityLocationResponseList: [
          {
            id: "loc-1",
            code: "WH-01",
            name: "Main Warehouse",
            type: "WAREHOUSE",
            active: true,
          },
        ],
      },
      _links: { self: { href: "/api/v1/facilities/locations?page=0&size=100" } },
      page: { size: 100, totalElements: 1, totalPages: 1, number: 0 },
    });
    const api = { followLink } as unknown as PlatformApiClient;
    const link = {
      href: "/api/v1/facilities/locations{?query,type,active,page,size}",
      templated: true,
    };

    const result = await locationService.searchLocations(api, link, {
      query: "Main",
      active: true,
      page: 0,
      size: 100,
    });

    expect(followLink).toHaveBeenCalledWith(link, "GET", undefined, {
      query: "Main",
      active: "true",
      page: "0",
      size: "100",
    });
    expect(result._embedded?.locationResponseList).toHaveLength(1);
    expect(result._embedded?.locationResponseList?.[0]?.id).toBe("loc-1");
  });
});
