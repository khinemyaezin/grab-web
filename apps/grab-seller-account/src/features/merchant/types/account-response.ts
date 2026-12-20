import { HalLinks, HateoasLink } from "@khinemyaezin/seller-api";
import { MerchantStatus, MerchantType, StorefrontStatus } from "./account-model";

export interface SellerAccountResponse {
  merchantId: string;
  businessType: string;
  status: string;
  legalName?: string | null;
  displayName?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  _links: HalLinks;
}

export type CreateSellerAccountResponse = SellerAccountResponse;

export type UpdateSellerAccountResponse = SellerAccountResponse;

export type SubmitSellerAccountResponse = SellerAccountResponse;

export interface C2CApplicationStatusResponse {
  merchantId: string;
  applicantUserId: string;
  type: MerchantType;
  status: MerchantStatus;
  primaryMarketCountryCode?: string | null;
  legalName?: string | null;
  displayName?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  addressCity?: string | null;
  addressRegion?: string | null;
  addressPostalCode?: string | null;
  addressCountryCode?: string | null;
  lifecycleReason?: string | null;
  completedContactInfo: boolean;
  completedBasicInfo: boolean;
  completedAddressInfo: boolean;
  _links: HalLinks;
}

export interface RetailerApplicationStatusResponse {
  merchantId: string;
  applicantUserId: string;
  type: MerchantType;
  status: MerchantStatus;
  primaryMarketCountryCode?: string | null;
  legalName?: string | null;
  displayName?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  registrationCountryCode?: string | null;
  registrationNumber?: string | null;
  lifecycleReason?: string | null;
  completedContactInfo: boolean;
  completedBasicInfo: boolean;
  completedBusinessRegistration: boolean;
  _links: HalLinks;
}

export interface StorefrontResponse {
  storefrontId: string;
  merchantId: string;
  name: string;
  slug: string;
  status: StorefrontStatus;
  lifecycleReason: string | null;
  createdAt: string;
  updatedAt: string;
  version: number;
  _links?: HalLinks;
}

export interface StorefrontsResponse {
  _embedded?: {
    storefrontResponseList?: StorefrontResponse[];
    storefrontResponses?: StorefrontResponse[];
  };
  _links?: Record<string, HateoasLink>;
}
