export type AccountBasicFormValues = {
  displayName: string;
  primaryMarketCountryCode: string;
};

export type AccountProfileFormValues = {
  legalName: string;
  displayName: string;
  contactEmail: string;
  contactPhone: string;
};

export type AccountBusinessRegistrationFormValues = {
  countryCode: string;
  registrationNumber: string;
};

export type AccountAddressFormValues = {
  addressLine1: string;
  addressLine2?: string;
  addressCity: string;
  addressRegion?: string;
  addressPostalCode: string;
  addressCountryCode: string;
};

export interface C2cProfileFormValues extends AccountProfileFormValues, AccountAddressFormValues {}

export interface RetailerProfileFormValues
  extends AccountProfileFormValues, AccountBusinessRegistrationFormValues {}

export type StorefrontFormValues = {
  name: string;
  slug: string;
};
