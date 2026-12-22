import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { createHostEventBus } from "@khinemyaezin/seller-api";
import { PlatformProvider } from "../context/platform-provider";
import { createMockPlatform } from "../test/create-mock-platform";
import {
  ContextBarValidationError,
  useContextBar,
  type UseContextBarOptions,
} from "./use-context-bar";

afterEach(cleanup);

function Harness(props: UseContextBarOptions) {
  useContextBar(props);
  return null;
}

describe("useContextBar", () => {
  it("emits success when onSave resolves", async () => {
    const events = createHostEventBus();
    const platform = createMockPlatform({ events });
    const savedListener = vi.fn();
    events.subscribe("form:saved:v1", savedListener);

    render(
      <PlatformProvider platform={platform}>
        <Harness dirty onSave={vi.fn()} groupId="group-1" />
      </PlatformProvider>,
    );

    await act(async () => {
      events.emit("form:save:v1", { producerId: "context-bar-1", groupId: "group-1" });
    });

    expect(savedListener).toHaveBeenCalledWith(
      expect.objectContaining({ groupId: "group-1", status: "success" }),
    );
  });

  it("emits aborted instead of failed for validation failures or false return", async () => {
    const events = createHostEventBus();
    const platform = createMockPlatform({ events });
    const savedListener = vi.fn();
    events.subscribe("form:saved:v1", savedListener);
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);

    const { rerender } = render(
      <PlatformProvider platform={platform}>
        <Harness
          dirty
          onSave={() => {
            throw new Error("Form validation failed");
          }}
          groupId="group-1"
        />
      </PlatformProvider>,
    );

    await act(async () => {
      events.emit("form:save:v1", { producerId: "context-bar-1", groupId: "group-1" });
    });

    rerender(
      <PlatformProvider platform={platform}>
        <Harness
          dirty
          onSave={() => {
            throw new ContextBarValidationError();
          }}
          groupId="group-1"
        />
      </PlatformProvider>,
    );

    await act(async () => {
      events.emit("form:save:v1", { producerId: "context-bar-1", groupId: "group-1" });
    });

    rerender(
      <PlatformProvider platform={platform}>
        <Harness dirty onSave={() => false} groupId="group-1" />
      </PlatformProvider>,
    );

    await act(async () => {
      events.emit("form:save:v1", { producerId: "context-bar-1", groupId: "group-1" });
    });

    expect(savedListener).toHaveBeenCalledTimes(3);
    for (const call of savedListener.mock.calls) {
      expect(call[0].status).toBe("aborted");
    }
    expect(consoleErrorSpy).not.toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
  });

  it("emits failed when onSave throws a runtime or API error", async () => {
    const events = createHostEventBus();
    const platform = createMockPlatform({ events });
    const savedListener = vi.fn();
    events.subscribe("form:saved:v1", savedListener);
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);

    render(
      <PlatformProvider platform={platform}>
        <Harness
          dirty
          onSave={() => {
            throw new Error("Network timeout");
          }}
          groupId="group-1"
        />
      </PlatformProvider>,
    );

    await act(async () => {
      events.emit("form:save:v1", { producerId: "context-bar-1", groupId: "group-1" });
    });

    expect(savedListener).toHaveBeenCalledWith(
      expect.objectContaining({
        groupId: "group-1",
        status: "failed",
        error: "Network timeout",
      }),
    );
    expect(consoleErrorSpy).toHaveBeenCalledOnce();
    consoleErrorSpy.mockRestore();
  });
});
