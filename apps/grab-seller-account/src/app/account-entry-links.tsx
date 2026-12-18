import { createContext, useContext, type ReactNode } from "react";
import type { HateoasLink } from "@khinemyaezin/seller-api";

type AccountModuleEntryLinks = {
  identityLink?: HateoasLink | null;
  regionLink?: HateoasLink | null;
};

const AccountModuleEntryLinksContext = createContext<AccountModuleEntryLinks>({});

export function AccountModuleEntryLinksProvider({
  identityLink,
  regionLink,
  children,
}: AccountModuleEntryLinks & { children: ReactNode }) {
  return (
    <AccountModuleEntryLinksContext.Provider value={{ identityLink, regionLink }}>
      {children}
    </AccountModuleEntryLinksContext.Provider>
  );
}

export function useIdentityEntryLink(): HateoasLink | null {
  return useContext(AccountModuleEntryLinksContext).identityLink ?? null;
}

export function useRegionEntryLink(): HateoasLink | null {
  return useContext(AccountModuleEntryLinksContext).regionLink ?? null;
}
