import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import type { AccessContextOption, SessionUser } from "@khinemyaezin/seller-contracts";
import { AuthContext, type AuthContextValue } from "../app/AuthContext";
import ContextSelectionPage from "./ContextSelectionPage";

const sampleContexts: AccessContextOption[] = [
  {
    assignmentId: "asg-1",
    roleCodes: ["MERCHANT_OWNER"],
    scopeKey: "merchant",
    scopeId: "m-1",
    title: "Sunrise Bakery",
    subtitle: "Merchant · Phnom Penh",
    selectHref: "/api/v1/identity/session/contexts/asg-1/select",
  },
];

const sampleUser: SessionUser = {
  id: "user-1",
  email: "seller@grab.com",
  name: "Seller One",
  accessContexts: [
    {
      assignmentId: "asg-1",
      roleCode: "MERCHANT_OWNER",
      scopeKey: "merchant",
      scopeId: "m-1",
      status: "ACTIVE",
    },
  ],
  contextSelectionRequired: true,
};

function renderPage(overrides: Partial<AuthContextValue> = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const authValue: AuthContextValue = {
    snapshot: {
      status: "authenticated",
      user: sampleUser,
      roles: [],
      permissions: [],
    },
    user: sampleUser,
    roles: [],
    permissions: [],
    isAuthenticated: true,
    isLoading: false,
    platform: {} as AuthContextValue["platform"],
    login: vi.fn(),
    refresh: vi.fn(),
    logout: vi.fn(),
    listAccessContexts: vi.fn().mockResolvedValue(sampleContexts),
    selectContext: vi.fn().mockResolvedValue(undefined),
    switchContext: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };

  render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={authValue}>
        <MemoryRouter initialEntries={["/contexts"]}>
          <Routes>
            <Route path="/contexts" element={<ContextSelectionPage />} />
            <Route path="/onboarding" element={<div>Onboarding Route</div>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );

  return { authValue };
}

describe("ContextSelectionPage", () => {
  it("lists available contexts and calls selectContext on click", async () => {
    const { authValue } = renderPage();

    const button = await screen.findByRole("button", { name: /sunrise bakery/i });
    expect(screen.getByText("Merchant · Phnom Penh")).toBeInTheDocument();
    expect(screen.getByText("Merchant Owner")).toBeInTheDocument();

    fireEvent.click(button);

    await waitFor(() => {
      expect(authValue.selectContext).toHaveBeenCalledWith(
        "/api/v1/identity/session/contexts/asg-1/select",
      );
    });
  });

  it("redirects to /onboarding when no contexts are returned", async () => {
    renderPage({
      listAccessContexts: vi.fn().mockResolvedValue([]),
    });

    await waitFor(() => {
      expect(screen.getByText("Onboarding Route")).toBeInTheDocument();
    });
  });

  it("offers retry and IAM picker fallback when loading fails", async () => {
    const { authValue } = renderPage({
      listAccessContexts: vi.fn().mockRejectedValue(new Error("500")),
    });

    const fallbackButton = await screen.findByRole("button", { name: /open iam picker/i });
    fireEvent.click(fallbackButton);

    await waitFor(() => {
      expect(authValue.switchContext).toHaveBeenCalledTimes(1);
    });
  });
});
