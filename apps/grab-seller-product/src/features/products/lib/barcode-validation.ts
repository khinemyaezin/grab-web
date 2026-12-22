export const BARCODE_PATTERN = /^([0-9]{8}|[0-9]{12,14}|[0-9]{9}[0-9X])$/;

export function normalizeBarcode(value?: string | null): string {
  return (value ?? "").trim().toUpperCase();
}

export function validateBarcode(value?: string | null): true | string {
  const normalized = normalizeBarcode(value);
  if (!normalized) {
    return true;
  }
  if (!BARCODE_PATTERN.test(normalized)) {
    return "Enter a valid UPC, EAN, GTIN, or ISBN barcode.";
  }
  return true;
}
