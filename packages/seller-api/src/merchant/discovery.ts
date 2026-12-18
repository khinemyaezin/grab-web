import type { HalLinks, HateoasLink } from "../hateoas.js";
import { SellerApiLinks } from "../hateoas/api-links.js";
import { resolveLink, resolveUrlTemplate } from "../hateoas/link-resolver.js";
import type { PlatformApiClient } from "@khinemyaezin/seller-contracts";
import type {
  MerchantAggregate,
  MerchantAggregateLinks,
  MerchantRoot,
  OnboardingApplicationsLinks,
  RegionRootLinks,
  SellerAccountResponse,
} from "./types.js";

export async function fetchMerchantRoot(
  api: PlatformApiClient,
  link: HateoasLink,
): Promise<MerchantRoot> {
  const response = await api.followLink<{ _links?: HalLinks }>(link, "GET");
  return {
    getMerchantOnboarding: resolveLink(
      response?._links,
      SellerApiLinks.merchantApplication.getMerchantOnboarding,
    ),
    getMerchant: resolveLink(response?._links, SellerApiLinks.merchant.getMerchant),
    getMerchantMember: resolveLink(response?._links, SellerApiLinks.merchantMember.getMember),
  };
}

export async function fetchOnboardingApplications(
  api: PlatformApiClient,
  onboardingLink: HateoasLink,
): Promise<OnboardingApplicationsLinks> {
  const onboarding = await api.followLink<{ _links?: HalLinks }>(onboardingLink, "GET");
  const applicationsLink = resolveLink(
    onboarding?._links,
    SellerApiLinks.merchantApplication.getApplication,
  );
  if (!applicationsLink) {
    return {};
  }
  const applications = await api.followLink<{ _links?: HalLinks }>(applicationsLink, "GET");
  return {
    getB2cApplication: resolveLink(
      applications?._links,
      SellerApiLinks.merchantApplication.getB2cApplication,
    ),
    createB2cApplication: resolveLink(
      applications?._links,
      SellerApiLinks.merchantApplication.createB2cApplication,
    ),
    getC2cApplication: resolveLink(
      applications?._links,
      SellerApiLinks.merchantApplication.getC2cApplication,
    ),
    createC2cApplication: resolveLink(
      applications?._links,
      SellerApiLinks.merchantApplication.createC2cApplication,
    ),
  };
}

export function extractMerchantAggregateLinks(links?: HalLinks): MerchantAggregateLinks {
  return {
    self: resolveLink(links, SellerApiLinks.discovery.self),
    updateMerchant: resolveLink(links, SellerApiLinks.merchant.updateMerchant),
    submitApplication: resolveLink(links, SellerApiLinks.merchantApplication.submitApplication),
    listMembers: resolveLink(links, SellerApiLinks.merchantMember.listMembers),
    listRoles: resolveLink(links, SellerApiLinks.merchantRole.listRoles),
    listStorefronts: resolveLink(links, SellerApiLinks.storefront.listStorefronts),
    createStorefront: resolveLink(links, SellerApiLinks.storefront.createStorefront),
    getStorefront: resolveLink(links, SellerApiLinks.storefront.getStorefront),
  };
}

export async function fetchMerchantAggregate(
  api: PlatformApiClient,
  getMerchantLink: HateoasLink,
  merchantId: string,
): Promise<MerchantAggregate> {
  const expanded = resolveUrlTemplate({ merchantId }, getMerchantLink);
  const merchant = await api.followLink<SellerAccountResponse>(expanded, "GET");
  return {
    merchant,
    links: extractMerchantAggregateLinks(merchant?._links),
  };
}

export async function fetchRegionRoot(
  api: PlatformApiClient,
  regionRootLink: HateoasLink,
): Promise<RegionRootLinks> {
  const response = await api.followLink<{ _links?: HalLinks }>(regionRootLink, "GET");
  return {
    listRegionCountries: resolveLink(response?._links, SellerApiLinks.region.listRegionCountries),
  };
}
