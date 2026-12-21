export function normalizeSku(sku: string | undefined | null): string {
  return (sku ?? "").trim().toLowerCase();
}

export function isSkuBlank(sku: string | undefined | null): boolean {
  return normalizeSku(sku).length === 0;
}

export function findDuplicateVariantSkuIndices(
  variants: ReadonlyArray<{ sku?: string | null }>,
): Set<number> {
  const seen = new Map<string, number[]>();
  variants.forEach((variant, index) => {
    const normalized = normalizeSku(variant?.sku);
    if (!normalized) {
      return;
    }
    const existing = seen.get(normalized);
    if (existing) {
      existing.push(index);
    } else {
      seen.set(normalized, [index]);
    }
  });

  const duplicates = new Set<number>();
  for (const indices of seen.values()) {
    if (indices.length > 1) {
      for (const idx of indices) {
        duplicates.add(idx);
      }
    }
  }
  return duplicates;
}

export function validateVariantSku(
  sku: string | undefined | null,
  index: number,
  variants: ReadonlyArray<{ sku?: string | null }>,
): true | string {
  const trimmed = (sku ?? "").trim();
  if (!trimmed) {
    return "SKU is required.";
  }
  if (trimmed.length > 100) {
    return "SKU must be at most 100 characters.";
  }
  const normalized = trimmed.toLowerCase();
  const hasDuplicate = variants.some(
    (other, otherIndex) => otherIndex !== index && normalizeSku(other?.sku) === normalized,
  );
  if (hasDuplicate) {
    return "Duplicate SKU across variants.";
  }
  return true;
}

export function validateStandaloneSku(sku: string | undefined | null): true | string {
  const trimmed = (sku ?? "").trim();
  if (!trimmed) {
    return "SKU is required.";
  }
  if (trimmed.length > 100) {
    return "SKU must be at most 100 characters.";
  }
  return true;
}
