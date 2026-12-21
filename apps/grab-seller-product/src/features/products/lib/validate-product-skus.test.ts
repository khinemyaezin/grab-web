import { describe, expect, it } from "vitest";
import {
  findDuplicateVariantSkuIndices,
  isSkuBlank,
  normalizeSku,
  validateStandaloneSku,
  validateVariantSku,
} from "./validate-product-skus";

describe("validate-product-skus", () => {
  it("normalizes and detects blank SKUs", () => {
    expect(normalizeSku("  SKU-Red-L  ")).toBe("sku-red-l");
    expect(isSkuBlank("   ")).toBe(true);
    expect(isSkuBlank("SKU-1")).toBe(false);
  });

  it("finds case-insensitive trimmed duplicate variant SKUs", () => {
    const duplicates = findDuplicateVariantSkuIndices([
      { sku: " TSHIRT-RED " },
      { sku: "tshirt-blue" },
      { sku: "tshirt-red" },
      { sku: "   " },
    ]);
    expect([...duplicates]).toEqual([0, 2]);
  });

  it("validates individual variant SKUs against blanks, length, and duplicates", () => {
    const variants = [{ sku: " SKU-A " }, { sku: "sku-a" }, { sku: "SKU-B" }];
    expect(validateVariantSku("   ", 0, variants)).toBe("SKU is required.");
    expect(validateVariantSku("A".repeat(101), 2, variants)).toBe(
      "SKU must be at most 100 characters.",
    );
    expect(validateVariantSku(" SKU-A ", 0, variants)).toBe("Duplicate SKU across variants.");
    expect(validateVariantSku("SKU-B", 2, variants)).toBe(true);
  });

  it("validates standalone SKUs", () => {
    expect(validateStandaloneSku("   ")).toBe("SKU is required.");
    expect(validateStandaloneSku("X".repeat(101))).toBe("SKU must be at most 100 characters.");
    expect(validateStandaloneSku("  MUG-01  ")).toBe(true);
  });
});
