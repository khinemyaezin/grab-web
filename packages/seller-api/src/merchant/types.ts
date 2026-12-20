import type { HalLinks, HateoasLink } from "../hateoas.js";

export interface SellerAccount {
  merchantId: string;
  applicantUserId?: string;
  type?: string;
  businessType?: string;
  legalName: string | null;
  displayName: string;
  status: string;
  _links?: HalLinks;
}

export type SellerAccountResponse = SellerAccount;

export interface MerchantRoot {
  getMerchantOnboarding?: HateoasLink;
  getMerchant?: HateoasLink;
  getMerchantMember?: HateoasLink;
}

export interface OnboardingApplicationsLinks {
  getB2cApplication?: HateoasLink;
  createB2cApplication?: HateoasLink;
  getC2cApplication?: HateoasLink;
  createC2cApplication?: HateoasLink;
}

export interface MerchantAggregateLinks {
  self?: HateoasLink;
  updateMerchant?: HateoasLink;
  submitApplication?: HateoasLink;
  listMembers?: HateoasLink;
  listRoles?: HateoasLink;
  listStorefronts?: HateoasLink;
  createStorefront?: HateoasLink;
  getStorefront?: HateoasLink;
}

export interface MerchantAggregate {
  merchant: SellerAccount;
  links: MerchantAggregateLinks;
}

export interface RegionRootLinks {
  listRegionCountries?: HateoasLink;
}

export interface SellerAccountService {
  getAccount: () => Promise<SellerAccount>;
}

export type SellerAccountServiceFacade = SellerAccountService;
