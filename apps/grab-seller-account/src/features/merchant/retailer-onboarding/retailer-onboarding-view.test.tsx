// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApiError } from "@khinemyaezin/seller-api";
import * as sellerUi from "@khinemyaezin/seller-ui";
import React from "react";
import { MemoryRouter } from "react-router";
import RetailerAccountOnboardingView from "./retailer-onboarding-view";

vi.mock("@khinemyaezin/seller-ui", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@khinemyaezin/seller-ui")>();
  return {
    ...actual,
    useApi: vi.fn(),
    usePlatform: vi.fn(),
  };
});

describe("RetailerAccountOnboardingView", () => {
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
      <RetailerAccountOnboardingView
        createApplicationLink={{ href: "/api/merchant/retailer" }}
        getApplicationLink={{ href: "/api/merchant/retailer/status" }}
      />,
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Account Registration" })).toBeInTheDocument();
    });
  });

  it("renders status view when application status is PENDING_REVIEW", async () => {
    mockApi.followLink.mockResolvedValue({
      status: "PENDING_REVIEW",
      type: "THIRD_PARTY",
      completedBasicInfo: true,
      completedContactInfo: true,
      completedBusinessRegistration: true,
      _links: {},
    });

    render(
      <RetailerAccountOnboardingView
        createApplicationLink={{ href: "/api/merchant/business" }}
        getApplicationLink={{ href: "/api/merchant/business" }}
      />,
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(screen.getByRole("status")).toBeInTheDocument();
      expect(screen.getByText("3P Business Merchant (B2C)")).toBeInTheDocument();
      expect(screen.getByText(/Application under review/i)).toBeInTheDocument();
    });
  });

  it("resumes Step 2 with pre-populated saved details", async () => {
    mockApi.followLink.mockResolvedValue({
      status: "DRAFT",
      type: "THIRD_PARTY",
      primaryMarketCountryCode: "SG",
      displayName: "Urban Wear",
      completedBasicInfo: true,
      completedContactInfo: false,
      completedBusinessRegistration: false,
      _links: {
        "update-merchant": { href: "/api/v1/merchants/mer-1" },
      },
    });

    render(
      <RetailerAccountOnboardingView
        createApplicationLink={{ href: "/api/merchant/business" }}
        getApplicationLink={{ href: "/api/merchant/business" }}
      />,
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Business Profile" })).toBeInTheDocument();
      expect(screen.getByLabelText(/Legal Business Name/i)).toBeInTheDocument();
      expect(screen.queryByLabelText(/Display Name/i)).not.toBeInTheDocument();
      expect(screen.getByDisplayValue("SG")).toBeInTheDocument();
    });
  });

  it("renders Step 3 review summary before submission", async () => {
    mockApi.followLink.mockResolvedValue({
      status: "DRAFT",
      type: "THIRD_PARTY",
      primaryMarketCountryCode: "SG",
      displayName: "Urban Wear",
      legalName: "Urban Wear Pte Ltd",
      contactEmail: "owner@urban.test",
      contactPhone: "+6591234567",
      registrationCountryCode: "SG",
      registrationNumber: "UEN-12345",
      completedBasicInfo: true,
      completedContactInfo: true,
      completedBusinessRegistration: true,
      _links: {
        "submit-application": { href: "/api/v1/onboarding/applications" },
      },
    });

    render(
      <RetailerAccountOnboardingView
        createApplicationLink={{ href: "/api/merchant/business" }}
        getApplicationLink={{ href: "/api/merchant/business" }}
      />,
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Submit for Review" })).toBeInTheDocument();
      expect(screen.getByText("Urban Wear Pte Ltd")).toBeInTheDocument();
      expect(screen.getByText("SG · UEN-12345")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /submit for review/i })).toBeInTheDocument();
    });
  });

  it("renders ACTIVE status card with Go to Seller Portal link", async () => {
    mockApi.followLink.mockResolvedValue({
      status: "ACTIVE",
      type: "THIRD_PARTY",
      completedBasicInfo: true,
      completedContactInfo: true,
      completedBusinessRegistration: true,
      _links: {},
    });

    render(
      <RetailerAccountOnboardingView
        createApplicationLink={{ href: "/api/v1/onboarding/applications/b2c" }}
        getApplicationLink={{ href: "/api/v1/onboarding/applications/b2c" }}
      />,
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(screen.getByRole("status")).toBeInTheDocument();
      expect(screen.getByText("Account active")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /go to seller portal/i })).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /start new application/i }),
      ).not.toBeInTheDocument();
    });
  });

  it("locks REJECTED application and allows starting a new application when link exists", async () => {
    mockApi.followLink.mockResolvedValue({
      status: "REJECTED",
      type: "THIRD_PARTY",
      completedBasicInfo: true,
      completedContactInfo: true,
      completedBusinessRegistration: true,
      _links: {
        "create-b2c-application": { href: "/api/v1/onboarding/applications/b2c" },
      },
    });

    render(
      <RetailerAccountOnboardingView
        createApplicationLink={{ href: "/api/v1/onboarding/applications/b2c" }}
        getApplicationLink={{ href: "/api/v1/onboarding/applications/b2c" }}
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

  it("locks CLOSED application and allows starting a new application when link exists", async () => {
    mockApi.followLink.mockResolvedValue({
      status: "CLOSED",
      type: "THIRD_PARTY",
      completedBasicInfo: true,
      completedContactInfo: true,
      completedBusinessRegistration: true,
      _links: {
        "create-b2c-application": { href: "/api/v1/onboarding/applications/b2c" },
      },
    });

    render(
      <RetailerAccountOnboardingView
        createApplicationLink={{ href: "/api/v1/onboarding/applications/b2c" }}
        getApplicationLink={{ href: "/api/v1/onboarding/applications/b2c" }}
      />,
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(screen.getByText("Account closed")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /start new application/i })).toBeInTheDocument();
    });
  });
});
