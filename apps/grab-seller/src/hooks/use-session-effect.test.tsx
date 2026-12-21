import { renderHook } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import type { PlatformEvents, SessionSnapshot } from "@khinemyaezin/seller-contracts";
import { useSessionEffects } from "./use-session-effect";

function createEvents(): PlatformEvents {
  return {
    emit: vi.fn(),
    subscribe: vi.fn(() => () => {}),
    clear: vi.fn(),
  } as unknown as PlatformEvents;
}

describe("useSessionEffects", () => {
  it.each(["/login/error?reason=expired", "/login/error/?reason=expired"])(
    "skips initial loadSession on %s to avoid spurious 401 session requests",
    (entry) => {
      const loadSession = vi
        .fn()
        .mockResolvedValue({ status: "anonymous" } satisfies SessionSnapshot);
      const refresh = vi.fn().mockResolvedValue(undefined);
      const events = createEvents();

      renderHook(
        () =>
          useSessionEffects({
            snapshot: { status: "loading" },
            loadSession,
            refresh,
            events,
          }),
        {
          wrapper: ({ children }) => (
            <MemoryRouter initialEntries={[entry]}>{children}</MemoryRouter>
          ),
        },
      );

      expect(loadSession).not.toHaveBeenCalled();
    },
  );

  it("calls loadSession on non-error routes", () => {
    const loadSession = vi
      .fn()
      .mockResolvedValue({ status: "anonymous" } satisfies SessionSnapshot);
    const refresh = vi.fn().mockResolvedValue(undefined);
    const events = createEvents();

    renderHook(
      () =>
        useSessionEffects({
          snapshot: { status: "loading" },
          loadSession,
          refresh,
          events,
        }),
      {
        wrapper: ({ children }) => <MemoryRouter initialEntries={["/"]}>{children}</MemoryRouter>,
      },
    );

    expect(loadSession).toHaveBeenCalledTimes(1);
  });
});
