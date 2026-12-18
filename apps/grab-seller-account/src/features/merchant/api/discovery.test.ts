import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { createApiClient } from "@khinemyaezin/seller-api";
import { server } from "@/test/server";
import {
  fetchMerchantAggregate,
  fetchMerchantRoot,
  fetchOnboardingApplications,
  fetchRegionRoot,
} from "./discovery";

describe("merchant discovery", () => {
  it("maps slimmed merchant root and traverses onboarding, aggregate, and region trees", async () => {
    const api = createApiClient({ baseUrl: "http://api.test" });
    server.use(
      http.get("http://api.test/api/v1/merchants", () =>
        HttpResponse.json(
          {
            _links: {
              self: { href: "/api/v1/merchants" },
              "get-merchant-onboarding": { href: "/api/v1/onboarding" },
              "get-merchant": { href: "/api/v1/merchants/{merchantId}", templated: true },
              "get-merchant-member": {
                href: "/api/v1/merchants/{merchantId}/members/{memberId}",
                templated: true,
              },
            },
          },
          { headers: { "content-type": "application/hal+json" } },
        ),
      ),
      http.get("http://api.test/api/v1/onboarding", () =>
        HttpResponse.json(
          {
            _links: {
              "get-application": { href: "/api/v1/onboarding/applications" },
            },
          },
          { headers: { "content-type": "application/hal+json" } },
        ),
      ),
      http.get("http://api.test/api/v1/onboarding/applications", () =>
        HttpResponse.json(
          {
            _links: {
              "create-b2c-application": { href: "/api/v1/onboarding/applications/b2c" },
              "get-b2c-application": { href: "/api/v1/onboarding/applications/b2c" },
              "create-c2c-application": { href: "/api/v1/onboarding/applications/c2c" },
              "get-c2c-application": { href: "/api/v1/onboarding/applications/c2c" },
            },
          },
          { headers: { "content-type": "application/hal+json" } },
        ),
      ),
      http.get("http://api.test/api/v1/merchants/mer-1", () =>
        HttpResponse.json(
          {
            merchantId: "mer-1",
            displayName: "Urban Wear",
            legalName: "Urban Wear Pte Ltd",
            status: "ACTIVE",
            _links: {
              self: { href: "/api/v1/merchants/mer-1" },
              "list-merchant-members": { href: "/api/v1/merchants/mer-1/members" },
              "list-merchant-roles": { href: "/api/v1/merchants/mer-1/roles" },
              "list-storefronts": { href: "/api/v1/merchants/mer-1/storefronts" },
              "create-storefront": { href: "/api/v1/merchants/mer-1/storefronts" },
              "get-storefront": {
                href: "/api/v1/merchants/mer-1/storefronts/{storefrontId}",
                templated: true,
              },
            },
          },
          { headers: { "content-type": "application/hal+json" } },
        ),
      ),
      http.get("http://api.test/api/v1/regions", () =>
        HttpResponse.json(
          {
            _links: {
              "list-region-countries": { href: "/api/v1/regions/countries" },
            },
          },
          { headers: { "content-type": "application/hal+json" } },
        ),
      ),
    );

    const root = await fetchMerchantRoot(api, { href: "/api/v1/merchants" });
    expect(root.getMerchantOnboarding?.href).toBe("/api/v1/onboarding");
    expect(root.getMerchant?.href).toBe("/api/v1/merchants/{merchantId}");
    expect(root.getMerchant?.templated).toBe(true);
    expect(root.getMerchantMember?.href).toBe("/api/v1/merchants/{merchantId}/members/{memberId}");

    const onboarding = await fetchOnboardingApplications(api, root.getMerchantOnboarding!);
    expect(onboarding.createB2cApplication?.href).toBe("/api/v1/onboarding/applications/b2c");
    expect(onboarding.getB2cApplication?.href).toBe("/api/v1/onboarding/applications/b2c");
    expect(onboarding.createC2cApplication?.href).toBe("/api/v1/onboarding/applications/c2c");
    expect(onboarding.getC2cApplication?.href).toBe("/api/v1/onboarding/applications/c2c");

    const aggregate = await fetchMerchantAggregate(api, root.getMerchant!, "mer-1");
    expect(aggregate.links.listMembers?.href).toBe("/api/v1/merchants/mer-1/members");
    expect(aggregate.links.listRoles?.href).toBe("/api/v1/merchants/mer-1/roles");
    expect(aggregate.links.listStorefronts?.href).toBe("/api/v1/merchants/mer-1/storefronts");
    expect(aggregate.links.getStorefront?.href).toBe(
      "/api/v1/merchants/mer-1/storefronts/{storefrontId}",
    );

    const region = await fetchRegionRoot(api, { href: "/api/v1/regions" });
    expect(region.listRegionCountries?.href).toBe("/api/v1/regions/countries");
  });
});
