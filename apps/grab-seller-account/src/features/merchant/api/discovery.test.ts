import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { createApiClient } from "@khinemyaezin/seller-api";
import { server } from "@/test/server";
import { fetchMerchantRoot } from "./discovery";

describe("merchant discovery", () => {
  it("maps merchant HAL relations including storefronts", async () => {
    const api = createApiClient({ baseUrl: "http://api.test" });
    server.use(
      http.get("http://api.test/merchants", () =>
        HttpResponse.json(
          {
            _links: {
              self: { href: "/merchants" },
              "list-merchants": { href: "/merchants/accounts" },
              "get-merchant": { href: "/api/v1/merchants/{merchantId}", templated: true },
              "create-business-merchant-application": {
                href: "/api/v1/merchants/applications/business",
              },
              "get-business-merchant-application": {
                href: "/api/v1/merchants/applications/business",
              },
              "list-storefronts": { href: "/merchants/storefronts" },
              "create-storefront": { href: "/merchants/storefronts" },
              "get-storefront": { href: "/merchants/storefronts/{id}", templated: true },
            },
          },
          { headers: { "content-type": "application/hal+json" } },
        ),
      ),
    );

    const root = await fetchMerchantRoot(api, { href: "/merchants" });
    expect(root.createRetailerApplication?.href).toBe("/api/v1/merchants/applications/business");
    expect(root.getRetailerApplication?.href).toBe("/api/v1/merchants/applications/business");
    expect(root.listStorefronts?.href).toBe("/merchants/storefronts");
    expect(root.createStorefront?.href).toBe("/merchants/storefronts");
    expect(root.getStorefront?.href).toBe("/merchants/storefronts/{id}");
    expect(root.getStorefront?.templated).toBe(true);
    expect(root.getMerchant?.href).toBe("/api/v1/merchants/{merchantId}");
    expect(root.getMerchant?.templated).toBe(true);
  });
});
