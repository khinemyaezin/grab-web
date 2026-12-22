import { ApiError } from "@khinemyaezin/seller-api";

export const STOREFRONT_SLUG_ERROR_CODES = new Set([
  "mer.domain.storefront.slug_duplicate",
  "mer.domain.storefront.slug_reserved",
  "mer.domain.storefront.slug_in_cooldown",
]);

export function problemDetailCode(error: unknown): string | undefined {
  if (error instanceof ApiError && error.data && typeof error.data === "object") {
    const code = (error.data as { code?: unknown }).code;
    if (typeof code === "string" && code.trim()) {
      return code.trim();
    }
  }
  return undefined;
}

export function isSlugConflictError(error: unknown): boolean {
  const code = problemDetailCode(error);
  return code !== undefined && STOREFRONT_SLUG_ERROR_CODES.has(code);
}

export function problemDetailMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError && error.data && typeof error.data === "object") {
    const detail = (error.data as { detail?: unknown }).detail;
    if (typeof detail === "string" && detail.trim()) {
      return detail;
    }
  }
  return fallback;
}
