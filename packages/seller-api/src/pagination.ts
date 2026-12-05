import type { PageInfo } from "@khinemyaezin/seller-contracts";

export type { PageInfo };

export interface Pageable {
  page: number;
  size: number;
}

export function toPageParams(pageable?: Pageable): Record<string, string> | undefined {
  if (!pageable) return undefined;
  return {
    page: String(pageable.page),
    size: String(pageable.size),
  };
}
