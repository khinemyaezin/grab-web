import type { HateoasLink } from "../hateoas.js";
import type {
  AccessContextOption,
  IdentityProfile,
  IdentityService,
  PlatformApiClient,
} from "@khinemyaezin/seller-contracts";
import type {
  IdentityLinks,
  RawAccessContextCollection,
  RawIdentityProfile,
  SessionLinks,
} from "./types.js";
import { convertToSessionLinks, identityLinkDiscovery } from "./link-discovery.js";
import { SellerApiLinks } from "../hateoas/api-links.js";
import { resolveLink } from "../hateoas/link-resolver.js";
import { isApiError } from "../client.js";

function resolveFormAction(href: string): string {
  return window.location?.href ? new URL(href, window.location.href).toString() : href;
}

async function submitCsrfFormPost(
  api: PlatformApiClient,
  csrfLink: HateoasLink,
  actionHref: string,
): Promise<void> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    throw new Error("Form navigation requires a browser window");
  }

  const csrf = await api.followLink<{ parameterName?: string; token?: string }>(csrfLink, "GET");
  if (!csrf?.parameterName || !csrf?.token) {
    throw new Error("CSRF endpoint returned an invalid token response");
  }

  const form = document.createElement("form");
  form.method = "POST";
  form.action = resolveFormAction(actionHref);
  form.hidden = true;

  const input = document.createElement("input");
  input.type = "hidden";
  input.name = csrf.parameterName;
  input.value = csrf.token;
  form.append(input);

  document.body.append(form);
  form.submit();
}

export function createIdentityService(
  api: PlatformApiClient,
  entryLink: HateoasLink,
): IdentityService {
  let discoveryPromise: Promise<IdentityLinks> | null = null;
  let sessionLinks: SessionLinks = {};
  let switchContextLink: HateoasLink | undefined;

  function ensureDiscovery(): Promise<IdentityLinks> {
    if (!discoveryPromise) {
      discoveryPromise = identityLinkDiscovery.root(api, entryLink).catch((error) => {
        discoveryPromise = null;
        throw error;
      });
    }
    return discoveryPromise;
  }

  async function fetchProfile(root: IdentityLinks): Promise<IdentityProfile> {
    if (!root.getSession) {
      throw new Error("Auth root does not expose a 'get-session' link");
    }
    const res = await api.followLink<RawIdentityProfile>(root.getSession, "GET");
    sessionLinks = convertToSessionLinks(res);
    const sessionSwitchLink = resolveLink(res._links, SellerApiLinks.session.switchContext);
    if (sessionSwitchLink) {
      switchContextLink = sessionSwitchLink;
    }
    return {
      id: res.id,
      email: res.email,
      name: res.name || res.email?.split("@")[0] || "",
      avatar: res.avatar || undefined,
      createdAt: res.createdAt,
      roles: res.roles || [],
      permissions: res.permissions || [],
      merchantType: res.merchantType ?? null,
      accessContexts: [...(res.accessContexts || [])],
      currentAccessContext: res.currentAccessContext,
      contextSelectionRequired: res.contextSelectionRequired ?? !res.currentAccessContext,
    };
  }

  async function fetchAccessAssignments(root: IdentityLinks): Promise<RawAccessContextCollection> {
    let listLink = sessionLinks.listAccessAssignments ?? root.listAccessAssignments;
    if (!listLink && root.getSession) {
      await fetchProfile(root);
      listLink = sessionLinks.listAccessAssignments;
    }
    if (!listLink) {
      throw new Error("Identity service does not expose a 'list-access-assignments' link");
    }

    const res = await api.followLink<RawAccessContextCollection>(listLink, "GET");
    const collectionSwitchLink = resolveLink(res?._links, SellerApiLinks.session.switchContext);
    if (collectionSwitchLink) {
      switchContextLink = collectionSwitchLink;
    }
    return res;
  }

  return {
    async getProfile(): Promise<IdentityProfile> {
      const root = await ensureDiscovery();
      return fetchProfile(root);
    },

    async listAccessContexts(): Promise<AccessContextOption[]> {
      const root = await ensureDiscovery();
      const res = await fetchAccessAssignments(root);
      const items = res?._embedded?.accessContextResponseList ?? [];
      return items.map((item) => ({
        assignmentId: item.assignmentId,
        roleCodes: Array.isArray(item.roleCodes) ? [...item.roleCodes] : [],
        scopeKey: item.scopeKey,
        scopeId: item.scopeId,
        expiresAt: item.expiresAt ?? undefined,
        title: item.title || item.scopeId,
        subtitle: item.subtitle ?? undefined,
        selectHref: resolveLink(item._links, SellerApiLinks.session.selectContext)?.href,
      }));
    },

    async selectContext(selectHref: string): Promise<void> {
      if (!selectHref?.trim()) {
        throw new Error("Context selection requires a valid 'select-context' link");
      }
      const root = await ensureDiscovery();
      if (!root.csrfToken) {
        throw new Error("Auth root does not expose a 'get-csrf-token' link");
      }
      await submitCsrfFormPost(api, root.csrfToken, selectHref);
    },

    async switchContext(): Promise<void> {
      const root = await ensureDiscovery();
      if (!root.csrfToken) {
        throw new Error("Auth root does not expose a 'get-csrf-token' link");
      }
      let switchLink = switchContextLink ?? root.switchContext;
      if (
        !switchLink &&
        (sessionLinks.listAccessAssignments || root.listAccessAssignments || root.getSession)
      ) {
        await fetchAccessAssignments(root);
        switchLink = switchContextLink;
      }
      if (!switchLink?.href) {
        throw new Error("Identity service does not expose a 'switch-context' link");
      }
      await submitCsrfFormPost(api, root.csrfToken, switchLink.href);
    },

    async login(): Promise<void> {
      const root = await ensureDiscovery();
      if (!root.login?.href) {
        throw new Error("Auth root does not expose a 'login' link");
      }
      if (typeof window === "undefined") {
        throw new Error("OIDC login requires a browser window");
      }

      if (typeof window.location.assign === "function") {
        window.location.assign(root.login.href);
      } else {
        window.location.href = root.login.href;
      }
    },

    async logout(): Promise<void> {
      const root = await ensureDiscovery();
      let logoutLink = sessionLinks.logout ?? root.logout;
      if (!logoutLink && root.getSession) {
        try {
          await fetchProfile(root);
          logoutLink = sessionLinks.logout;
        } catch {
          // Proceed to missing-link check below if session cannot be resolved
        }
      }
      if (!logoutLink) {
        throw new Error("Session does not expose a 'logout' link");
      }
      if (typeof window === "undefined") {
        throw new Error("OIDC logout requires a browser window");
      }

      let logoutUrl: string | undefined;
      try {
        const res = await api.followLink<{ logoutUrl?: string; url?: string }>(logoutLink, "POST");
        logoutUrl = res?.logoutUrl || res?.url;
      } catch (err: unknown) {
        if (isApiError(err)) {
          if (err.body && typeof err.body === "object") {
            const body = err.body as { logoutUrl?: string; url?: string };
            logoutUrl = body.logoutUrl || body.url;
          }
          if (!logoutUrl && (err.status === 303 || err.status === 302)) {
            logoutUrl = "/";
          }
        } else if (typeof document !== "undefined" && root.csrfToken) {
          try {
            await submitCsrfFormPost(api, root.csrfToken, logoutLink.href);
            return;
          } catch {
            // Fall back to home navigation below if CSRF retrieval or form submission fails
          }
        }
      }

      if (logoutUrl) {
        if (typeof window.location.assign === "function") {
          window.location.assign(logoutUrl);
        } else {
          window.location.href = logoutUrl;
        }
        return;
      }
      const destination = "/";
      if (typeof window.location.assign === "function") {
        window.location.assign(destination);
      } else {
        window.location.href = destination;
      }
    },
  };
}
