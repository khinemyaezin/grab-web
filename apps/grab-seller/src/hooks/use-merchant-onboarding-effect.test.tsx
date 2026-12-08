import { act, renderHook } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import type {
  AccessContext,
  PlatformEvents,
  SellerPlatform,
  SessionSnapshot,
} from "@khinemyaezin/seller-contracts";
import { AuthContext, type AuthContextValue } from "../app/AuthContext";
import { useMerchantOnboardingEffect } from "./use-merchant-onboarding-effect";

const merchantContext: AccessContext = {
  assignmentId: "asg-1",
  roleCode: "MERCHANT_ADMIN",
  scopeKey: "merchant.account",
  scopeId: "merchant-1",
  status: "ACTIVE",
};

function createHarness(initialSnapshot: SessionSnapshot) {
  let snapshot = initialSnapshot;
  const listeners = new Map<string, Set<() => void>>();

  const events = {
    subscribe: vi.fn((topic: string, handler: () => void) => {
      const set = listeners.get(topic) ?? new Set<() => void>();
      set.add(handler);
      listeners.set(topic, set);
      return () => set.delete(handler);
    }),
    emit: vi.fn((topic: string) => {
      for (const handler of listeners.get(topic) ?? []) {
        handler();
      }
    }),
  } as unknown as PlatformEvents;

  const refresh = vi.fn();
  const switchContext = vi.fn().mockResolvedValue(undefined);

  const platform = {
    version: "1",
    session: {
      getSnapshot: () => snapshot,
      subscribe: vi.fn(() => () => {}),
      refresh,
      expire: vi.fn(),
      logout: vi.fn(),
      switchContext,
    },
    events,
    navigation: { navigate: vi.fn() },
    config: { appName: "Test", apiBaseUrl: "http://api.test" },
    api: {} as SellerPlatform["api"],
  } satisfies SellerPlatform;

  const authValue: AuthContextValue = {
    snapshot,
    user: snapshot.status === "authenticated" ? snapshot.user : null,
    roles: snapshot.status === "authenticated" ? snapshot.roles : [],
    permissions: snapshot.status === "authenticated" ? snapshot.permissions : [],
    isAuthenticated: snapshot.status === "authenticated",
    isLoading: false,
    platform,
    login: vi.fn(),
    refresh: vi.fn(),
    logout: vi.fn(),
    listAccessContexts: vi.fn(),
    selectContext: vi.fn(),
    switchContext: vi.fn(),
  };

  let latestPathname = "/onboarding/individual";
  function LocationObserver() {
    latestPathname = useLocation().pathname;
    return null;
  }

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter initialEntries={["/onboarding/individual"]}>
        <AuthContext.Provider value={authValue}>
          <LocationObserver />
          {children}
        </AuthContext.Provider>
      </MemoryRouter>
    );
  }

  return {
    Wrapper,
    refresh,
    switchContext,
    emitSuccess: () => events.emit("seller-merchant:registration-success:v1", {}),
    setSnapshot: (next: SessionSnapshot) => {
      snapshot = next;
    },
    getPathname: () => latestPathname,
  };
}

describe("useMerchantOnboardingEffect", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls switchContext and avoids navigating to / when contextSelectionRequired is true after refresh", async () => {
    const harness = createHarness({
      status: "authenticated",
      user: {
        id: "user-1",
        email: "seller@grab.com",
        name: "Seller",
        accessContexts: [],
        contextSelectionRequired: true,
      },
      roles: [],
      permissions: [],
    });

    harness.refresh.mockImplementation(async () => {
      harness.setSnapshot({
        status: "authenticated",
        user: {
          id: "user-1",
          email: "seller@grab.com",
          name: "Seller",
          accessContexts: [merchantContext],
          currentAccessContext: undefined,
          contextSelectionRequired: true,
        },
        roles: [],
        permissions: [],
      });
    });

    renderHook(() => useMerchantOnboardingEffect(), { wrapper: harness.Wrapper });

    await act(async () => {
      harness.emitSuccess();
      await Promise.resolve();
    });

    expect(harness.refresh).toHaveBeenCalledTimes(1);
    expect(harness.switchContext).toHaveBeenCalledTimes(1);
    expect(harness.getPathname()).toBe("/onboarding/individual");
  });

  it("navigates to home when context is already bound after refresh", async () => {
    const harness = createHarness({
      status: "authenticated",
      user: {
        id: "user-1",
        email: "seller@grab.com",
        name: "Seller",
        accessContexts: [],
        contextSelectionRequired: true,
      },
      roles: [],
      permissions: [],
    });

    harness.refresh.mockImplementation(async () => {
      harness.setSnapshot({
        status: "authenticated",
        user: {
          id: "user-1",
          email: "seller@grab.com",
          name: "Seller",
          accessContexts: [merchantContext],
          currentAccessContext: merchantContext,
          contextSelectionRequired: false,
        },
        roles: ["MERCHANT_ADMIN"],
        permissions: [],
      });
    });

    renderHook(() => useMerchantOnboardingEffect(), { wrapper: harness.Wrapper });

    await act(async () => {
      harness.emitSuccess();
      await Promise.resolve();
    });

    expect(harness.refresh).toHaveBeenCalledTimes(1);
    expect(harness.switchContext).not.toHaveBeenCalled();
    expect(harness.getPathname()).toBe("/");
  });

  it("stays on onboarding when no non-global contexts exist yet", async () => {
    const harness = createHarness({
      status: "authenticated",
      user: {
        id: "user-1",
        email: "seller@grab.com",
        name: "Seller",
        accessContexts: [],
        contextSelectionRequired: true,
      },
      roles: [],
      permissions: [],
    });

    harness.refresh.mockResolvedValue(undefined);

    renderHook(() => useMerchantOnboardingEffect(), { wrapper: harness.Wrapper });

    await act(async () => {
      harness.emitSuccess();
      await Promise.resolve();
    });

    expect(harness.refresh).toHaveBeenCalledTimes(1);
    expect(harness.switchContext).not.toHaveBeenCalled();
    expect(harness.getPathname()).toBe("/onboarding/individual");
  });
});
