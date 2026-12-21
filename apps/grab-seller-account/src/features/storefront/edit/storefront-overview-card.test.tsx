import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StorefrontOverviewCard } from "./storefront-overview-card";
import type { StorefrontResponse } from "@/features/storefront/types";

const mockEmit = vi.fn();

vi.mock("@khinemyaezin/seller-ui", () => ({
  usePlatform: () => ({
    config: {
      appName: "Grab Store",
      apiBaseUrl: "/api/v1",
      storefrontBaseUrl: "http://localhost:4000",
    },
    events: { emit: mockEmit },
  }),
}));

describe("StorefrontOverviewCard", () => {
  const writeText = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
  });

  it("displays status, seller type, channel, currency, and emits linkCopied on copy", async () => {
    const onLifecycleEvent = vi.fn();
    const storefront: StorefrontResponse = {
      storefrontId: "sf-1",
      merchantId: "m-1",
      sellerType: "THIRD_PARTY",
      salesChannelId: "ch-1",
      salesChannelName: "Own Website",
      currencyCode: "SGD",
      name: "Urban Wear",
      slug: "urban-wear",
      status: "ACTIVE",
    };

    render(<StorefrontOverviewCard storefront={storefront} onLifecycleEvent={onLifecycleEvent} />);

    expect(screen.getByText("ACTIVE")).toBeInTheDocument();
    expect(screen.getByText("3P Business Merchant (B2C)")).toBeInTheDocument();
    expect(screen.getByText("Own Website")).toBeInTheDocument();
    expect(screen.getByText("SGD")).toBeInTheDocument();
    expect(screen.getByText("http://localhost:4000/s/urban-wear")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /copy link/i }));

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith("http://localhost:4000/s/urban-wear");
      expect(screen.getByRole("button", { name: /copied/i })).toBeInTheDocument();
      expect(onLifecycleEvent).toHaveBeenCalledWith({ type: "linkCopied" });
    });
    expect(mockEmit).not.toHaveBeenCalled();
  });
});
