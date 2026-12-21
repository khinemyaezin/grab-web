// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApiError } from "@khinemyaezin/seller-api";
import * as sellerUi from "@khinemyaezin/seller-ui";
import React from "react";
import { MemoryRouter } from "react-router";
import C2cAccountOnboardingView from "./c2c-onboarding-view";

vi.mock("@khinemyaezin/seller-ui", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@khinemyaezin/seller-ui")>();
  return {
    ...actual,
    useApi: vi.fn(),
    usePlatform: vi.fn(),
  };
});

vi.mock("@/features/merchant/api/use-root", () => ({
  useRegionCountriesLink: () => ({ href: "/api/v1/regions/countries" }),
}));

describe("C2cAccountOnboardingView", () => {
  let queryClient: QueryClient;
  const mockApi = {
    followLink: vi.fn(),
  };

  const createWrapper = () => {
    return ({ children }: { children: React.ReactNode }) => (
      <MemoryRouter>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </MemoryRouter>
    );
  };

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    vi.clearAllMocks();
    vi.mocked(sellerUi.useApi).mockReturnValue(mockApi as any);
    vi.mocked(sellerUi.usePlatform).mockReturnValue({
      events: { emit: vi.fn(), subscribe: vi.fn() },
      session: { refresh: vi.fn() },
    } as any);
  });

  it("renders Account Registration step when application is 404", async () => {
    mockApi.followLink.mockRejectedValue(new ApiError(404, "Not found", null));

    render(
      <C2cAccountOnboardingView
        createApplicationLink={{ href: "/api/merchant/c2c" }}
        getApplicationLink={{ href: "/api/merchant/c2c/status" }}
      />,
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Account Registration" })).toBeInTheDocument();
    });
  });

  it("renders status view when application status is ACTIVE", async () => {
    mockApi.followLink.mockResolvedValue({
      status: "ACTIVE",
      type: "C2C_SELLER",
      completedBasicInfo: true,
      completedContactInfo: true,
      completedAddressInfo: true,
      _links: {},
    });

    render(
      <C2cAccountOnboardingView
        createApplicationLink={{ href: "/api/merchant/c2c" }}
        getApplicationLink={{ href: "/api/merchant/c2c/status" }}
      />,
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(screen.getByRole("status")).toBeInTheDocument();
      expect(screen.getByText("Casual C2C Seller")).toBeInTheDocument();
      expect(screen.getByText(/Account active/i)).toBeInTheDocument();
    });
  });

  it("resumes Step 2 with pickup/return address fields and zero business registration fields", async () => {
    mockApi.followLink.mockResolvedValue({
      status: "DRAFT",
      type: "C2C_SELLER",
      primaryMarketCountryCode: "SG",
      displayName: "Alex Closet",
      completedBasicInfo: true,
      completedContactInfo: false,
      completedAddressInfo: false,
      _links: {
        "update-merchant": { href: "/api/v1/merchants/mer-c2c" },
      },
    });

    render(
      <C2cAccountOnboardingView
        createApplicationLink={{ href: "/api/merchant/c2c" }}
        getApplicationLink={{ href: "/api/merchant/c2c/status" }}
      />,
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Contact & Pickup Address" })).toBeInTheDocument();
      expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
      expect(screen.queryByLabelText(/Display Name/i)).not.toBeInTheDocument();
      expect(screen.getByLabelText(/Pickup \/ Return Street Address/i)).toBeInTheDocument();
      expect(screen.getByDisplayValue("SG")).toBeInTheDocument();
      expect(screen.queryByLabelText(/Registration Number/i)).not.toBeInTheDocument();
    });
  });

  it("renders Step 3 review summary with pickup/return address and Activate Store CTA", async () => {
    mockApi.followLink.mockResolvedValue({
      merchantId: "mer-c2c",
      status: "DRAFT",
      type: "C2C_SELLER",
      primaryMarketCountryCode: "SG",
      displayName: "Alex Closet",
      legalName: "Alex Tan",
      contactEmail: "alex@test.com",
      contactPhone: "+6591112222",
      addressLine1: "12 Orchard Rd",
      addressCity: "Singapore",
      addressPostalCode: "238858",
      addressCountryCode: "SG",
      completedBasicInfo: true,
      completedContactInfo: true,
      completedAddressInfo: true,
      _links: {
        "submit-application": { href: "/api/v1/onboarding/applications" },
      },
    });

    render(
      <C2cAccountOnboardingView
        createApplicationLink={{ href: "/api/merchant/c2c" }}
        getApplicationLink={{ href: "/api/merchant/c2c/status" }}
      />,
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Review & Activate" })).toBeInTheDocument();
      expect(screen.getByText("12 Orchard Rd, Singapore, 238858, SG")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Activate Store/i })).toBeInTheDocument();
    });
  });

  it("locks REJECTED C2C application and allows starting a new application when link exists", async () => {
    mockApi.followLink.mockResolvedValue({
      status: "REJECTED",
      type: "C2C_SELLER",
      completedBasicInfo: true,
      completedContactInfo: true,
      completedAddressInfo: true,
      _links: {
        "create-c2c-application": { href: "/api/v1/onboarding/applications/c2c" },
      },
    });

    render(
      <C2cAccountOnboardingView
        createApplicationLink={{ href: "/api/v1/onboarding/applications/c2c" }}
        getApplicationLink={{ href: "/api/v1/onboarding/applications/c2c" }}
      />,
      { wrapper: createWrapper() },
    );

    const reapplyButton = await screen.findByRole("button", { name: /start new application/i });
    expect(screen.getByText("Application rejected")).toBeInTheDocument();

    fireEvent.click(reapplyButton);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Account Registration" })).toBeInTheDocument();
      expect(screen.getByLabelText(/Display Name/i)).toBeInTheDocument();
    });
  });

  it("locks CLOSED C2C application and shows Start New Application when link exists", async () => {
    mockApi.followLink.mockResolvedValue({
      status: "CLOSED",
      type: "C2C_SELLER",
      completedBasicInfo: true,
      completedContactInfo: true,
      completedAddressInfo: true,
      _links: {
        "create-c2c-application": { href: "/api/v1/onboarding/applications/c2c" },
      },
    });

    render(
      <C2cAccountOnboardingView
        createApplicationLink={{ href: "/api/v1/onboarding/applications/c2c" }}
        getApplicationLink={{ href: "/api/v1/onboarding/applications/c2c" }}
      />,
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(screen.getByText("Account closed")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /start new application/i })).toBeInTheDocument();
    });
  });
});
