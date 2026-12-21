import { useCallback, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  ACCESS_CONTEXT_STATUS,
  GLOBAL_SCOPE_ID,
  type PlatformEvents,
  type SessionSnapshot,
  type SessionUser,
  routes,
} from "@khinemyaezin/seller-contracts";

const ONBOARDING_PATH = `/${routes.onboarding}`;

const isLoginErrorPath = (pathname: string) =>
  pathname.replace(/^\/+|\/+$/g, "") === routes.loginError;

const isAuthPath = (pathname: string) => {
  const normalized = pathname.startsWith("/") ? pathname.slice(1) : pathname;
  return (
    normalized === routes.login ||
    normalized.startsWith(`${routes.login}/`) ||
    normalized === routes.register ||
    normalized.startsWith(`${routes.register}/`)
  );
};

const hasNonGlobalContext = (user: SessionUser) =>
  user.accessContexts.some(
    (ctx) => ctx.scopeId !== GLOBAL_SCOPE_ID && ctx.status === ACCESS_CONTEXT_STATUS.ACTIVE,
  );

const currentPath = (location: ReturnType<typeof useLocation>) =>
  `${location.pathname}${location.search}${location.hash}`;

export function useSessionEffects({
  snapshot,
  loadSession,
  refresh,
  switchContext,
  onSessionCleared,
  events,
}: {
  snapshot: SessionSnapshot;
  loadSession: (signal?: AbortSignal) => Promise<SessionSnapshot>;
  refresh: () => Promise<void>;
  switchContext?: () => Promise<void>;
  onSessionCleared?: () => void;
  events: PlatformEvents;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const bootstrappedRef = useRef(false);
  const contextSwitchAttemptedRef = useRef(false);
  const onLoginError = isLoginErrorPath(location.pathname);

  const requestContextSelection = useCallback(() => {
    if (!switchContext || contextSwitchAttemptedRef.current) {
      return;
    }
    contextSwitchAttemptedRef.current = true;
    void switchContext().catch((err) => {
      console.warn("[Session] Failed to initiate context selection", err);
    });
  }, [switchContext]);

  useEffect(() => {
    if (onLoginError) {
      bootstrappedRef.current = false;
      return;
    }
    if (bootstrappedRef.current) return;
    bootstrappedRef.current = true;
    const controller = new AbortController();
    void loadSession(controller.signal);
    return () => {
      bootstrappedRef.current = false;
      controller.abort();
    };
  }, [loadSession, onLoginError]);

  useEffect(() => {
    let lastVisibilityRefresh = 0;
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible" && snapshot.status === "authenticated") {
        const now = Date.now();
        if (now - lastVisibilityRefresh > 30_000) {
          lastVisibilityRefresh = now;
          void refresh().catch((err) => {
            console.warn("[Session] Tab revalidation failed", err);
          });
        }
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [refresh, snapshot.status]);

  useEffect(() => {
    if (snapshot.status === "anonymous") {
      contextSwitchAttemptedRef.current = false;
      if (!isAuthPath(location.pathname)) {
        navigate(`/${routes.login}`, {
          replace: true,
          state: { from: currentPath(location) },
        });
      }
      return;
    }

    if (snapshot.status === "authenticated") {
      if (!hasNonGlobalContext(snapshot.user)) {
        contextSwitchAttemptedRef.current = false;
        if (!location.pathname.startsWith(ONBOARDING_PATH)) {
          navigate(ONBOARDING_PATH, { replace: true });
        }
      } else if (snapshot.user.contextSelectionRequired) {
        requestContextSelection();
      } else {
        contextSwitchAttemptedRef.current = false;
        if (isAuthPath(location.pathname)) {
          navigate("", { replace: true });
        }
      }
    }
  }, [location, navigate, requestContextSelection, snapshot]);

  useEffect(() => {
    const handleAuthRedirect = (next: SessionSnapshot) => {
      if (next.status === "authenticated") {
        if (!hasNonGlobalContext(next.user)) {
          navigate(ONBOARDING_PATH, { replace: true });
        } else if (next.user.contextSelectionRequired) {
          requestContextSelection();
        } else {
          navigate("", { replace: true });
        }
      }
    };

    const unsubAccessContextOnSelect = events.subscribe("auth:context-selected:v1", () => {
      contextSwitchAttemptedRef.current = false;
      onSessionCleared?.();
      events.clear();
      void loadSession().then(handleAuthRedirect);
    });

    return () => {
      unsubAccessContextOnSelect();
    };
  }, [events, loadSession, navigate, onSessionCleared, requestContextSelection]);
}
