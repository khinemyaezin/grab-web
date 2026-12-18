import type { HalLinks, HateoasLink } from "../hateoas.js";
import { SellerApiLinks } from "../hateoas/api-links.js";
import { resolveLink } from "../hateoas/link-resolver.js";
import type { PlatformApiClient } from "@khinemyaezin/seller-contracts";
import type { IdentityLinks, SessionLinks } from "./types.js";

export const convertToIdentityLinks = (resp: { _links?: HalLinks }): IdentityLinks => {
  return {
    self: resolveLink(resp._links, SellerApiLinks.discovery.self),
    getSession: resolveLink(resp._links, SellerApiLinks.session.getSession),
    login: resolveLink(resp._links, SellerApiLinks.auth.login),
    register: resolveLink(resp._links, SellerApiLinks.auth.register),
    logout: resolveLink(resp._links, SellerApiLinks.auth.logout),
    csrfToken: resolveLink(resp._links, SellerApiLinks.auth.csrf),
    listAccessAssignments: resolveLink(resp._links, SellerApiLinks.session.listAccessAssignments),
    listAccessInvitations: resolveLink(resp._links, SellerApiLinks.session.listAccessInvitations),
    switchContext: resolveLink(resp._links, SellerApiLinks.session.switchContext),
  };
};

export const convertToSessionLinks = (resp: { _links?: HalLinks }): SessionLinks => {
  return {
    self: resolveLink(resp._links, SellerApiLinks.discovery.self),
    logout: resolveLink(resp._links, SellerApiLinks.auth.logout),
    listAccessAssignments: resolveLink(resp._links, SellerApiLinks.session.listAccessAssignments),
    listAccessInvitations: resolveLink(resp._links, SellerApiLinks.session.listAccessInvitations),
  };
};

export const identityLinkDiscovery = {
  root: async (api: PlatformApiClient, link: HateoasLink): Promise<IdentityLinks> => {
    return api.followLink<{ _links?: HalLinks }>(link, "GET").then(convertToIdentityLinks);
  },
};

export async function fetchSessionLinks(
  api: PlatformApiClient,
  identityEntryLink: HateoasLink,
): Promise<SessionLinks> {
  const authRoot = await identityLinkDiscovery.root(api, identityEntryLink);
  if (!authRoot.getSession) {
    return {};
  }
  const session = await api.followLink<{ _links?: HalLinks }>(authRoot.getSession, "GET");
  return convertToSessionLinks(session ?? {});
}
