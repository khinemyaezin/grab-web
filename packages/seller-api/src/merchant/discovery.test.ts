import { describe, expect, it, vi } from "vitest";
import type { PlatformApiClient } from "@khinemyaezin/seller-contracts";
import {
  fetchMerchantAggregate,
  fetchMerchantRoot,
  fetchOnboardingApplications,
  fetchRegionRoot,
} from "./discovery.js";

describe("merchant tree discovery", () => {
  it("parses slimmed merchant root links", async () => {
    const api = {
      followLink: vi.fn().mockResolvedValueOnce({
        _links: {
          "get-merchant-onboarding": { href: "/api/v1/onboarding" },
          "get-merchant": { href: "/api/v1/merchants/{merchantId}", templated: true },
          "get-merchant-member": {
            href: "/api/v1/merchants/{merchantId}/members/{memberId}",
            templated: true,
          },
        },
      }),
    } as unknown as PlatformApiClient;

    const root = await fetchMerchantRoot(api, { href: "/api/v1/merchants" });

    expect(root.getMerchantOnboarding?.href).toBe("/api/v1/onboarding");
    expect(root.getMerchant?.href).toBe("/api/v1/merchants/{merchantId}");
    expect(root.getMerchantMember?.href).toBe("/api/v1/merchants/{merchantId}/members/{memberId}");
  });

  it("traverses onboarding -> applications hub for b2c and c2c links", async () => {
    const api = {
      followLink: vi
        .fn()
        .mockResolvedValueOnce({
          _links: { "get-application": { href: "/api/v1/onboarding/applications" } },
        })
        .mockResolvedValueOnce({
          _links: {
            "get-b2c-application": { href: "/api/v1/onboarding/applications/b2c" },
            "create-b2c-application": { href: "/api/v1/onboarding/applications/b2c" },
            "get-c2c-application": { href: "/api/v1/onboarding/applications/c2c" },
            "create-c2c-application": { href: "/api/v1/onboarding/applications/c2c" },
          },
        }),
    } as unknown as PlatformApiClient;

    const links = await fetchOnboardingApplications(api, { href: "/api/v1/onboarding" });

    expect(links.getB2cApplication?.href).toBe("/api/v1/onboarding/applications/b2c");
    expect(links.createB2cApplication?.href).toBe("/api/v1/onboarding/applications/b2c");
    expect(links.getC2cApplication?.href).toBe("/api/v1/onboarding/applications/c2c");
    expect(links.createC2cApplication?.href).toBe("/api/v1/onboarding/applications/c2c");
  });

  it("fetches merchant aggregate and extracts collection and storefront links", async () => {
    const api = {
      followLink: vi.fn().mockResolvedValueOnce({
        merchantId: "mer-1",
        displayName: "Fresh Mart",
        legalName: "Fresh Mart Pte Ltd",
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
      }),
    } as unknown as PlatformApiClient;

    const aggregate = await fetchMerchantAggregate(
      api,
      { href: "/api/v1/merchants/{merchantId}", templated: true },
      "mer-1",
    );

    expect(api.followLink).toHaveBeenCalledWith(
      { href: "/api/v1/merchants/mer-1", templated: true },
      "GET",
    );
    expect(aggregate.links.listMembers?.href).toBe("/api/v1/merchants/mer-1/members");
    expect(aggregate.links.listRoles?.href).toBe("/api/v1/merchants/mer-1/roles");
    expect(aggregate.links.listStorefronts?.href).toBe("/api/v1/merchants/mer-1/storefronts");
    expect(aggregate.links.getStorefront?.href).toBe(
      "/api/v1/merchants/mer-1/storefronts/{storefrontId}",
    );
  });

  it("fetches region root and extracts list-region-countries link", async () => {
    const api = {
      followLink: vi.fn().mockResolvedValueOnce({
        _links: { "list-region-countries": { href: "/api/v1/regions/countries" } },
      }),
    } as unknown as PlatformApiClient;

    const region = await fetchRegionRoot(api, { href: "/api/v1/regions" });
    expect(region.listRegionCountries?.href).toBe("/api/v1/regions/countries");
  });
});
