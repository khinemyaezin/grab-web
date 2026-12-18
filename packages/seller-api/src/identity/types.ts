import type { HalLinks, HateoasLink } from "../hateoas.js";
import type { AccessContext } from "@khinemyaezin/seller-contracts";

export interface IdentityLinks {
  self?: HateoasLink;
  getSession?: HateoasLink;
  login?: HateoasLink;
  register?: HateoasLink;
  logout?: HateoasLink;
  csrfToken?: HateoasLink;
  listAccessAssignments?: HateoasLink;
  listAccessInvitations?: HateoasLink;
  switchContext?: HateoasLink;
}

export interface SessionLinks {
  self?: HateoasLink;
  logout?: HateoasLink;
  listAccessAssignments?: HateoasLink;
  listAccessInvitations?: HateoasLink;
}

export interface RawIdentityProfile {
  id: string;
  email: string;
  name?: string;
  avatar?: string;
  createdAt: string;
  roles?: string[];
  permissions?: string[];
  merchantType?: string | null;
  status?: string;
  accessContexts: AccessContext[];
  currentAccessContext?: AccessContext;
  contextSelectionRequired?: boolean;
  _links?: HalLinks;
}

export interface RawAccessContextItem {
  assignmentId: string;
  roleCodes?: string[];
  scopeKey: string;
  scopeId: string;
  expiresAt?: string | null;
  title?: string;
  subtitle?: string | null;
  _links?: HalLinks;
}

export interface RawAccessContextCollection {
  _embedded?: {
    accessContextResponseList?: RawAccessContextItem[];
  };
  _links?: HalLinks;
}
