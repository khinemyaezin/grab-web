import type { ReactNode } from "react";
import { EntryLinkProvider, PlatformProvider } from "@khinemyaezin/seller-ui";
import { HateoasLink } from "@khinemyaezin/seller-api";
import { SellerPlatform } from "@khinemyaezin/seller-contracts";
import { AccountModuleEntryLinksProvider } from "./account-entry-links";

export default function AccountProviders({
  link,
  identityLink,
  regionLink,
  platform,
  children,
}: {
  link: HateoasLink;
  identityLink?: HateoasLink | null;
  regionLink?: HateoasLink | null;
  platform?: SellerPlatform;
  children: ReactNode;
}) {
  return (
    <PlatformProvider platform={platform}>
      <EntryLinkProvider link={link}>
        <AccountModuleEntryLinksProvider identityLink={identityLink} regionLink={regionLink}>
          {children}
        </AccountModuleEntryLinksProvider>
      </EntryLinkProvider>
    </PlatformProvider>
  );
}
