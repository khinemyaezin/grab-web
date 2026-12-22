import { describe, expect, it } from "vitest";
import { normalizeBarcode, validateBarcode } from "./barcode-validation";

describe("barcode-validation", () => {
  it("allows blank optional barcodes", () => {
    expect(validateBarcode("")).toBe(true);
    expect(validateBarcode("   ")).toBe(true);
    expect(validateBarcode(null)).toBe(true);
  });

  it("accepts EAN-8, UPC-12, EAN-13, GTIN-14, and ISBN-10 with trailing X", () => {
    expect(validateBarcode("12345678")).toBe(true);
    expect(validateBarcode("012345678905")).toBe(true);
    expect(validateBarcode("4006381333931")).toBe(true);
    expect(validateBarcode("00012345678905")).toBe(true);
    expect(validateBarcode("080442957x")).toBe(true);
    expect(normalizeBarcode(" 080442957x ")).toBe("080442957X");
  });

  it("rejects malformed lengths and non-numeric bodies", () => {
    expect(validateBarcode("12345")).not.toBe(true);
    expect(validateBarcode("ABCDEFGHIJKL")).not.toBe(true);
    expect(validateBarcode("123456789012345")).not.toBe(true);
  });
});
