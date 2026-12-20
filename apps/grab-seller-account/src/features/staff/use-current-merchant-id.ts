import { useSessionSnapshot } from "@khinemyaezin/seller-ui";

const MERCHANT_ACCOUNT_SCOPE_KEY = "merchant.account";
const WILDCARD_SCOPE_ID = "*";

export function useCurrentMerchantId(): string | undefined {
  const snapshot = useSessionSnapshot();
  if (snapshot.status !== "authenticated") {
    return undefined;
  }
  const scope = snapshot.user.currentAccessContext;
  if (
    !scope ||
    scope.scopeKey !== MERCHANT_ACCOUNT_SCOPE_KEY ||
    scope.scopeId === WILDCARD_SCOPE_ID
  ) {
    return undefined;
  }
  return scope.scopeId;
}
