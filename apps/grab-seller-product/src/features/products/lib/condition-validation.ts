import type { ProductCondition } from "@/features/products/types";

export const PRODUCT_CONDITIONS: readonly ProductCondition[] = [
  "NEW",
  "USED",
  "REFURBISHED",
] as const;

export const MAX_CONDITION_NOTE_LENGTH = 500;

export function normalizeCondition(value?: string | null): ProductCondition {
  const normalized = (value ?? "").trim().toUpperCase();
  if (normalized === "USED" || normalized === "REFURBISHED") {
    return normalized;
  }
  return "NEW";
}

export function requiresConditionNote(condition?: string | null): boolean {
  const normalized = (condition ?? "").trim().toUpperCase();
  return normalized === "USED" || normalized === "REFURBISHED";
}

export function validateCondition(condition?: string | null): true | string {
  const normalized = (condition ?? "").trim().toUpperCase();
  if (normalized === "NEW" || normalized === "USED" || normalized === "REFURBISHED") {
    return true;
  }
  return "Select a valid item condition.";
}

export function validateConditionNote(
  value?: string | null,
  condition?: string | null,
): true | string {
  const trimmed = (value ?? "").trim();
  if (trimmed.length > MAX_CONDITION_NOTE_LENGTH) {
    return `Condition notes must be at most ${MAX_CONDITION_NOTE_LENGTH} characters.`;
  }
  if (requiresConditionNote(condition) && trimmed.length === 0) {
    return "Condition notes are required for Used and Refurbished items.";
  }
  return true;
}

export function formatConditionLabel(condition?: string | null): string {
  const normalized = normalizeCondition(condition);
  switch (normalized) {
    case "USED":
      return "Used";
    case "REFURBISHED":
      return "Refurbished";
    default:
      return "New";
  }
}

export function conditionBadgeVariant(
  condition?: string | null,
): "default" | "secondary" | "outline" {
  const normalized = normalizeCondition(condition);
  switch (normalized) {
    case "USED":
      return "secondary";
    case "REFURBISHED":
      return "outline";
    default:
      return "default";
  }
}
