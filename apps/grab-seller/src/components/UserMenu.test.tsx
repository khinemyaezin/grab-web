import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { AccessContextOption, SessionUser } from "@khinemyaezin/seller-contracts";
import { MemoryRouter } from "react-router";
import { AuthContext, type AuthContextValue } from "../app/AuthContext";
import { UserMenu } from "./UserMenu";

const sampleContexts: AccessContextOption[] = [
  {
    assignmentId: "asg-1",
    roleCodes: ["MERCHANT_OWNER"],
    scopeKey: "merchant",
    scopeId: "m-1",
    title: "Sunrise Bakery",
    subtitle: "Merchant · Phnom Penh",
    selectHref: "/api/v1/identity/session/access-assignments/asg-1/selection",
  },
  {
    assignmentId: "asg-2",
    roleCodes: ["STORE_MANAGER"],
    scopeKey: "store",
    scopeId: "s-2",
    title: "Riverside Cafe",
    subtitle: "Store · Siem Reap",
    selectHref: "/api/v1/identity/session/access-assignments/asg-2/selection",
  },
];

describe("UserMenu", () => {
  const mockUser: SessionUser = {
    id: "user-1",
    name: "John Doe",
    email: "john@example.com",
    avatar: "https://avatar.test/pic.png",
    accessContexts: [
      {
        assignmentId: "asg-1",
        roleCode: "MERCHANT_OWNER",
        scopeKey: "merchant",
        scopeId: "m-1",
        status: "ACTIVE",
      },
      {
        assignmentId: "asg-2",
        roleCode: "STORE_MANAGER",
        scopeKey: "store",
        scopeId: "s-2",
        status: "ACTIVE",
      },
    ],
    currentAccessContext: {
      assignmentId: "asg-1",
      roleCode: "MERCHANT_OWNER",
      scopeKey: "merchant",
      scopeId: "m-1",
      status: "ACTIVE",
    },
  };

  it("renders user details, context switcher section, and logout option when opened", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const handleLogout = vi.fn();
    const selectContext = vi.fn().mockResolvedValue(undefined);
    const authValue: AuthContextValue = {
      snapshot: {
        status: "authenticated",
        user: mockUser,
        roles: ["MERCHANT_OWNER"],
        permissions: [],
      },
      user: mockUser,
      roles: ["MERCHANT_OWNER"],
      permissions: [],
      isAuthenticated: true,
      isLoading: false,
      platform: {} as AuthContextValue["platform"],
      login: vi.fn(),
      refresh: vi.fn(),
      logout: handleLogout,
      listAccessContexts: vi.fn().mockResolvedValue(sampleContexts),
      selectContext,
      switchContext: vi.fn().mockResolvedValue(undefined),
    };

    render(
      <MemoryRouter>
        <QueryClientProvider client={queryClient}>
          <AuthContext.Provider value={authValue}>
            <UserMenu
              user={mockUser}
              onLogout={handleLogout}
              trigger={<button>User Profile</button>}
            />
          </AuthContext.Provider>
        </QueryClientProvider>
      </MemoryRouter>,
    );

    const trigger = screen.getByRole("button", { name: "User Profile" });
    expect(trigger).toBeInTheDocument();

    fireEvent.pointerDown(trigger);

    expect(screen.getByText("john@example.com")).toBeInTheDocument();
    expect(screen.getByText("Switch context")).toBeInTheDocument();

    const onboardingItem = screen.getByRole("menuitem", { name: /onboarding/i });
    expect(onboardingItem).toHaveAttribute("href", "/onboarding");

    const otherContextItem = await screen.findByRole("menuitem", { name: /riverside cafe/i });
    fireEvent.click(otherContextItem);

    await waitFor(() => {
      expect(selectContext).toHaveBeenCalledWith(
        "/api/v1/identity/session/access-assignments/asg-2/selection",
      );
    });

    const logoutItem = screen.getByRole("menuitem", { name: /log out/i });
    expect(logoutItem).toBeInTheDocument();

    fireEvent.click(logoutItem);
    expect(handleLogout).toHaveBeenCalledTimes(1);
  });
});
