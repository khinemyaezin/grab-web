import type { HateoasLink } from "@khinemyaezin/seller-contracts";

export type { HateoasLink };

export interface HateoasPageMetadata {
  size: number;
  totalElements: number;
  totalPages: number;
  number: number;
}

export type HalLinks = Record<string, HateoasLink>;

export type PaginationLinks = {
  first?: HateoasLink;
  prev?: HateoasLink;
  self: HateoasLink;
  next?: HateoasLink;
  last?: HateoasLink;
};
