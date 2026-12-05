import { ReactNode, useMemo, useRef, createContext, useContext } from "react";
import { useNavigate } from "react-router";
import { createApiClient, createHostEventBus } from "@khinemyaezin/seller-api";
import { PlatformProvider } from "@khinemyaezin/seller-ui";
import type {
  PlatformEvents,
  SellerRuntimeConfig,
  SessionApi,
  SessionSnapshot,
  SellerPlatform,
} from "@khinemyaezin/seller-contracts";

export type ShellSessionBridge = React.MutableRefObject<SessionApi | null>;

export interface ShellPlatformContextValue {
  sessionBridge: ShellSessionBridge;
  events: PlatformEvents;
}

const SHELL_PLATFORM_CONTEXT_KEY = Symbol.for("@khinemyaezin/grab-seller/ShellPlatformContext");
const globalScope = globalThis as unknown as Record<PropertyKey, unknown>;

const INITIAL_SESSION_SNAPSHOT: SessionSnapshot = { status: "loading" };

export const ShellPlatformContext: React.Context<ShellPlatformContextValue | null> =
  (globalScope[SHELL_PLATFORM_CONTEXT_KEY] as
    React.Context<ShellPlatformContextValue | null> | undefined) ??
  ((globalScope[SHELL_PLATFORM_CONTEXT_KEY] = createContext<ShellPlatformContextValue | null>(
    null,
  )) as React.Context<ShellPlatformContextValue | null>);

export function useShellPlatform(): ShellPlatformContextValue {
  const ctx = useContext(ShellPlatformContext);
  if (!ctx) {
    throw new Error("useShellPlatform must be used within ShellPlatformProvider");
  }
  return ctx;
}

export function ShellPlatformProvider({
  runtimeConfig,
  children,
}: {
  runtimeConfig: Readonly<SellerRuntimeConfig>;
  children: ReactNode;
}) {
  const navigate = useNavigate();

  const sessionBridge = useRef<SessionApi | null>(null);

  const session = useMemo<SessionApi>(
    () => ({
      getSnapshot: () => sessionBridge.current?.getSnapshot() ?? INITIAL_SESSION_SNAPSHOT,
      subscribe: (listener) => sessionBridge.current?.subscribe(listener) ?? (() => {}),
      refresh: () => (sessionBridge.current ? sessionBridge.current.refresh() : Promise.resolve()),
      expire: (reason) => sessionBridge.current?.expire(reason),
      login: () =>
        sessionBridge.current?.login ? sessionBridge.current.login() : Promise.resolve(),
      logout: () => (sessionBridge.current ? sessionBridge.current.logout() : Promise.resolve()),
      selectContext: (selectHref) =>
        sessionBridge.current?.selectContext
          ? sessionBridge.current.selectContext(selectHref)
          : Promise.resolve(),
      switchContext: () =>
        sessionBridge.current?.switchContext
          ? sessionBridge.current.switchContext()
          : Promise.resolve(),
    }),
    [],
  );

  const api = useMemo(
    () =>
      createApiClient({
        baseUrl: runtimeConfig.apiBaseUrl,
        platform: {
          session: {
            expire: (reason) => session.expire(reason),
          },
        },
      }),
    [runtimeConfig.apiBaseUrl, session],
  );

  const events = useMemo<PlatformEvents>(() => createHostEventBus(), []);

  const platform = useMemo<SellerPlatform>(
    () =>
      Object.freeze({
        version: "1.0.0",
        session,
        events,
        navigation: {
          navigate(path: string, options?: { replace?: boolean }) {
            navigate(path, { replace: options?.replace });
          },
        },
        config: runtimeConfig,
        api,
      }),
    [api, events, navigate, runtimeConfig, session],
  );

  const value = useMemo<ShellPlatformContextValue>(
    () => ({
      sessionBridge,
      events,
    }),
    [events],
  );

  return (
    <PlatformProvider platform={platform}>
      <ShellPlatformContext.Provider value={value}>{children}</ShellPlatformContext.Provider>
    </PlatformProvider>
  );
}
