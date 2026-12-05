import { createContext, useContext } from "react";
import {
  type AccessContextOption,
  type SellerPlatform,
  type SessionSnapshot,
  type SessionUser,
} from "@khinemyaezin/seller-contracts";

/**
 * AuthContext is a derived convenience view for shell components.
 * Note: `platform.session` via `useSessionSnapshot()` is the authoritative source of truth.
 */
export type AuthContextValue = {
  snapshot: SessionSnapshot;
  user: SessionUser | null;
  roles: readonly string[];
  permissions: readonly string[];
  isAuthenticated: boolean;
  isLoading: boolean;
  platform: SellerPlatform;
  login: () => Promise<void>;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
  listAccessContexts: () => Promise<AccessContextOption[]>;
  selectContext: (selectHref: string) => Promise<void>;
  switchContext: () => Promise<void>;
};

const AUTH_CONTEXT_KEY = Symbol.for("@khinemyaezin/grab-seller/AuthContext");
const globalScope = globalThis as unknown as Record<PropertyKey, unknown>;

export const AuthContext: React.Context<AuthContextValue | null> =
  (globalScope[AUTH_CONTEXT_KEY] as React.Context<AuthContextValue | null> | undefined) ??
  ((globalScope[AUTH_CONTEXT_KEY] = createContext<AuthContextValue | null>(
    null,
  )) as React.Context<AuthContextValue | null>);

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}
