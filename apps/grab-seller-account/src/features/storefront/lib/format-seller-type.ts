export function formatSellerTypeLabel(sellerType?: string | null): string {
  if (!sellerType) {
    return "3P Seller";
  }
  const normalized = sellerType.toUpperCase();
  if (normalized === "C2C_SELLER") {
    return "Casual C2C Seller";
  }
  if (normalized === "THIRD_PARTY") {
    return "3P Business Merchant (B2C)";
  }
  return sellerType;
}
