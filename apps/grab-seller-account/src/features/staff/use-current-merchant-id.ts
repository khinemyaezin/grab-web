import { useSessionSnapshot } from "@khinemyaezin/seller-ui";

export function useCurrentMerchantId(): string | undefined {
  const snapshot = useSessionSnapshot();
  if (snapshot.status !== "authenticated") {
    return undefined;
  }
  const scope = snapshot.user.currentAccessContext;
  if (!scope || scope.scopeKey !== "merchant.account" || scope.scopeId === "*") {
    return undefined;
  }
  return scope.scopeId;
}
