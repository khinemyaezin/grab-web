// @vitest-environment jsdom

import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  ApiError,
  createHostEventBus,
  type HateoasLink,
  SellerApiLinks,
} from "@khinemyaezin/seller-api";
import * as sellerUi from "@khinemyaezin/seller-ui";
import React from "react";
import type { CreateSellerAccountResponse } from "@/features/merchant/types";
import { useOnboardingFlow } from "./use-onboarding-flow";

vi.mock("@khinemyaezin/seller-ui", () => ({
  useApi: vi.fn(),
  usePlatform: vi.fn(),
}));

describe("useOnboardingFlow", () => {
  let queryClient: QueryClient;
  const mockApi = {
    followLink: vi.fn(),
  };
  const mockEvents = createHostEventBus();
  const mockSession = {
    refresh: vi.fn().mockResolvedValue(undefined),
    expire: vi.fn(),
    getSnapshot: vi.fn(),
    subscribe: vi.fn(),
    logout: vi.fn(),
  };
  const mockPlatform = {
    events: mockEvents,
    session: mockSession,
    config: { appName: "Test", apiBaseUrl: "/api" },
  };

  const createWrapper = () => {
    return ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    vi.clearAllMocks();
    vi.mocked(sellerUi.useApi).mockReturnValue(mockApi as any);
    vi.mocked(sellerUi.usePlatform).mockReturnValue(mockPlatform as any);
  });

  it("derives account-registration step when API returns 404", async () => {
    const error404 = new ApiError(404, "Application not found", null);
    mockApi.followLink.mockRejectedValue(error404);

    const getLink: HateoasLink = { href: "/api/merchant/c2c-app" };
    const { result } = renderHook(
      () =>
        useOnboardingFlow({
          getApplicationLink: getLink,
          variant: "c2c",
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.activeStepId).toBe("account-registration");
    });
  });

  it("derives profile-details step when completedBasicInfo is true", async () => {
    mockApi.followLink.mockResolvedValue({
      status: "DRAFT",
      completedBasicInfo: true,
      completedContactInfo: false,
      _links: {
        [SellerApiLinks.merchant.updateMerchant]: {
          href: "/api/merchant/profile",
        },
      },
    });

    const getLink: HateoasLink = { href: "/api/merchant/c2c-app" };
    const { result } = renderHook(
      () =>
        useOnboardingFlow({
          getApplicationLink: getLink,
          variant: "c2c",
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.activeStepId).toBe("profile-details");
    });
    expect(result.current.completeProfileLink?.href).toBe("/api/merchant/profile");
  });

  it("keeps c2c on profile-details until completedAddressInfo is also true", async () => {
    mockApi.followLink.mockResolvedValue({
      status: "DRAFT",
      completedBasicInfo: true,
      completedContactInfo: true,
      completedAddressInfo: false,
      _links: {
        [SellerApiLinks.merchant.updateMerchant]: {
          href: "/api/merchant/profile",
        },
      },
    });

    const getLink: HateoasLink = { href: "/api/merchant/c2c-app" };
    const { result } = renderHook(
      () =>
        useOnboardingFlow({
          getApplicationLink: getLink,
          variant: "c2c",
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.activeStepId).toBe("profile-details");
    });
  });

  it("derives review step when completedContactInfo and completedAddressInfo are true", async () => {
    mockApi.followLink.mockResolvedValue({
      status: "DRAFT",
      completedBasicInfo: true,
      completedContactInfo: true,
      completedAddressInfo: true,
      _links: {
        [SellerApiLinks.merchantApplication.submitApplication]: {
          href: "/api/merchant/submit",
        },
      },
    });

    const getLink: HateoasLink = { href: "/api/merchant/c2c-app" };
    const { result } = renderHook(
      () =>
        useOnboardingFlow({
          getApplicationLink: getLink,
          variant: "c2c",
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.activeStepId).toBe("review");
    });
    expect(result.current.submitApplicationLink?.href).toBe("/api/merchant/submit");
  });

  it("updates step immediately upon onBasicInfoSuccess and onProfileSuccess without timers", async () => {
    mockApi.followLink.mockRejectedValue(new ApiError(404, "Not found", null));

    const getLink: HateoasLink = { href: "/api/merchant/c2c-app" };
    const { result } = renderHook(
      () =>
        useOnboardingFlow({
          getApplicationLink: getLink,
          variant: "c2c",
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.activeStepId).toBe("account-registration");
    });

    act(() => {
      result.current.onBasicInfoSuccess(
        {
          [SellerApiLinks.merchant.updateMerchant]: {
            href: "/api/merchant/profile-new",
          },
        },
        {
          merchantId: "mer-c2c",
          businessType: "C2C_SELLER",
          legalName: "",
          displayName: "Alex Closet",
          status: "DRAFT",
          createdAt: "",
          updatedAt: "",
          _links: {},
        } satisfies CreateSellerAccountResponse,
      );
    });

    expect(result.current.activeStepId).toBe("profile-details");
    expect(result.current.completeProfileLink?.href).toBe("/api/merchant/profile-new");
    expect(result.current.initialDisplayName).toBe("Alex Closet");

    act(() => {
      result.current.onProfileSuccess({
        [SellerApiLinks.merchantApplication.submitApplication]: {
          href: "/api/merchant/submit-new",
        },
      });
    });

    expect(result.current.activeStepId).toBe("review");
    expect(result.current.submitApplicationLink?.href).toBe("/api/merchant/submit-new");
  });

  it("submits successfully: refetches, refreshes session, emits event once, and calls onSuccess", async () => {
    mockApi.followLink.mockResolvedValue({
      status: "DRAFT",
      completedBasicInfo: true,
      completedContactInfo: true,
      completedAddressInfo: true,
      _links: {},
    });

    const onSuccess = vi.fn();
    const eventListener = vi.fn();
    mockEvents.subscribe("seller-merchant:registration-success:v1", eventListener);

    const getLink: HateoasLink = { href: "/api/merchant/c2c-app" };
    const { result } = renderHook(
      () =>
        useOnboardingFlow({
          getApplicationLink: getLink,
          onSuccess,
          variant: "c2c",
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.activeStepId).toBe("review");
    });

    await act(async () => {
      await result.current.onSubmitSuccess();
    });

    expect(mockSession.refresh).toHaveBeenCalledOnce();
    expect(eventListener).toHaveBeenCalledOnce();
    expect(onSuccess).toHaveBeenCalledOnce();
  });

  it("keeps retailer on profile-details until completedBusinessRegistration is also true", async () => {
    mockApi.followLink.mockResolvedValue({
      status: "DRAFT",
      completedBasicInfo: true,
      completedContactInfo: true,
      completedBusinessRegistration: false,
      _links: {
        [SellerApiLinks.merchant.updateMerchant]: {
          href: "/api/merchant/profile",
        },
      },
    });

    const getLink: HateoasLink = { href: "/api/merchant/business" };
    const { result } = renderHook(
      () =>
        useOnboardingFlow({
          getApplicationLink: getLink,
          variant: "retailer",
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.activeStepId).toBe("profile-details");
    });
  });

  it("derives review step for retailer when basic, contact, and business registration are complete", async () => {
    mockApi.followLink.mockResolvedValue({
      status: "DRAFT",
      completedBasicInfo: true,
      completedContactInfo: true,
      completedBusinessRegistration: true,
      _links: {
        [SellerApiLinks.merchantApplication.submitApplication]: {
          href: "/api/merchant/submit",
        },
      },
    });

    const getLink: HateoasLink = { href: "/api/merchant/business" };
    const { result } = renderHook(
      () =>
        useOnboardingFlow({
          getApplicationLink: getLink,
          variant: "retailer",
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.activeStepId).toBe("review");
    });
    expect(result.current.submitApplicationLink?.href).toBe("/api/merchant/submit");
  });

  it("resets override state when getApplicationLink changes", async () => {
    mockApi.followLink.mockRejectedValue(new ApiError(404, "Not found", null));

    let getLink: HateoasLink = { href: "/api/merchant/app-1" };
    const { result, rerender } = renderHook(
      () =>
        useOnboardingFlow({
          getApplicationLink: getLink,
          variant: "c2c",
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.activeStepId).toBe("account-registration");
    });

    act(() => {
      result.current.onBasicInfoSuccess({
        [SellerApiLinks.merchant.updateMerchant]: {
          href: "/api/merchant/profile-1",
        },
      });
    });

    expect(result.current.activeStepId).toBe("profile-details");

    // Change link
    getLink = { href: "/api/merchant/app-2" };
    rerender();

    await waitFor(() => {
      expect(result.current.activeStepId).toBe("account-registration");
    });
  });

  it("resets rejected retailer application back to account-registration when reapplying", async () => {
    mockApi.followLink.mockResolvedValue({
      merchantId: "mer-old",
      status: "REJECTED",
      type: "THIRD_PARTY",
      completedBasicInfo: true,
      completedContactInfo: true,
      completedBusinessRegistration: true,
      _links: {
        [SellerApiLinks.merchantApplication.createB2cApplication]: {
          href: "/api/v1/onboarding/applications/b2c",
        },
      },
    });

    const { result } = renderHook(
      () =>
        useOnboardingFlow({
          getApplicationLink: { href: "/api/v1/onboarding/applications/b2c" },
          variant: "retailer",
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.applicationState?.status).toBe("REJECTED");
      expect(result.current.reapplyLink?.href).toBe("/api/v1/onboarding/applications/b2c");
    });

    act(() => {
      result.current.resetToNewApplication();
    });

    expect(result.current.isReapplying).toBe(true);
    expect(result.current.activeStepId).toBe("account-registration");
    expect(result.current.applicationState).toBeUndefined();
    expect(result.current.applicationId).toBeUndefined();
  });
});
