import { PlatformApiClient } from "./api.js";
import type {} from "./events/core.js";
import { PlatformEvents } from "./events/index.js";
import type { SellerRuntimeConfig } from "./runtime.js";

export type UserRole = string;

export const GLOBAL_SCOPE_ID = "*";

export const ACCESS_CONTEXT_STATUS = {
  ACTIVE: "ACTIVE",
  SUSPENDED: "SUSPENDED",
} as const;

export type AccessContext = {
  assignmentId: string;
  platformCode?: string;
  roleCode: string;
  scopeKey: string;
  scopeId: string;
  status: string;
};

export type AccessContextOption = {
  assignmentId: string;
  roleCodes: string[];
  scopeKey: string;
  scopeId: string;
  expiresAt?: string;
  title: string;
  subtitle?: string;
  selectHref?: string;
};

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  merchantType?: string | null;
  accessContexts: AccessContext[];
  currentAccessContext?: AccessContext;
  contextSelectionRequired?: boolean;
};

export type User = SessionUser & {
  createdAt?: string;
};

export type SessionSnapshot =
  | { status: "loading" }
  | { status: "anonymous" }
  | {
      status: "authenticated";
      user: SessionUser;
      roles: readonly string[];
      permissions: readonly string[];
    };

export type SessionExpiredReason = "refresh-failed" | "unauthorized" | "logout" | "manual";

export interface SessionApi {
  getSnapshot(): SessionSnapshot;
  subscribe(listener: (snapshot: SessionSnapshot) => void): () => void;
  refresh(): Promise<void>;
  expire(reason?: SessionExpiredReason): void;
  login?(): Promise<void>;
  logout(): Promise<void>;
  selectContext?(selectHref: string): Promise<void>;
  switchContext?(): Promise<void>;
}

export interface SellerPlatform {
  readonly version: string;
  readonly session: SessionApi;
  readonly events: PlatformEvents;
  readonly navigation: PlatformNavigation;
  readonly config: Readonly<SellerRuntimeConfig>;
  readonly api: PlatformApiClient;
}

export interface PlatformNavigation {
  navigate(path: string, options?: { replace?: boolean }): void;
}

export interface MfeLifecycle<Props = Record<string, unknown>> {
  mount(container: HTMLElement, props: MfeMountProps & Props): MfeHandle;
}

export interface MfeMountProps {
  platform: SellerPlatform;
  basePath: string;
}

export interface MfeHandle {
  unmount(): void;
  update?(props: Partial<MfeMountProps>): void;
}

export type AuthState = {
  snapshot: SessionSnapshot;
  user: SessionUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
};
