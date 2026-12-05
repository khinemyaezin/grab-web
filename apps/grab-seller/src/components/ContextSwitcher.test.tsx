import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { AccessContextOption, SessionUser } from "@khinemyaezin/seller-contracts";
import {
  DropdownMenu,
  DropdownMenuContent,
} from "@khinemyaezin/seller-ui/components/dropdown-menu";
import { AuthContext, type AuthContextValue } from "../app/AuthContext";
import { ContextSwitcher } from "./ContextSwitcher";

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
  {
    assignmentId: "asg-2",
    roleCodes: ["STORE_MANAGER"],
    scopeKey: "store",
    scopeId: "s-2",
    title: "Riverside Cafe",
    subtitle: "Store · Siem Reap",
    selectHref: "/api/v1/identity/session/contexts/asg-2/select",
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
  contextSelectionRequired: false,
};

function renderSwitcher(overrides: Partial<AuthContextValue> = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const authValue: AuthContextValue = {
    snapshot: {
      status: "authenticated",
      user: sampleUser,
      roles: ["MERCHANT_OWNER"],
      permissions: [],
    },
    user: sampleUser,
    roles: ["MERCHANT_OWNER"],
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
        <DropdownMenu open>
          <DropdownMenuContent>
            <ContextSwitcher />
          </DropdownMenuContent>
        </DropdownMenu>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );

  return { authValue };
}

describe("ContextSwitcher", () => {
  it("renders contexts, marks active item, and triggers 1-click switch on another context", async () => {
    const { authValue } = renderSwitcher();

    await waitFor(() => {
      expect(screen.getByText("Sunrise Bakery")).toBeInTheDocument();
    });

    expect(screen.getByText("Riverside Cafe")).toBeInTheDocument();
    expect(screen.getByText("Store · Siem Reap")).toBeInTheDocument();
    expect(screen.getByText("Store Manager")).toBeInTheDocument();

    const activeItem = screen.getByRole("menuitem", { name: /sunrise bakery/i });
    expect(activeItem).toHaveAttribute("aria-current", "true");
    fireEvent.click(activeItem);
    expect(authValue.selectContext).not.toHaveBeenCalled();

    const otherItem = screen.getByRole("menuitem", { name: /riverside cafe/i });
    fireEvent.click(otherItem);

    await waitFor(() => {
      expect(authValue.selectContext).toHaveBeenCalledWith(
        "/api/v1/identity/session/contexts/asg-2/select",
      );
    });
  });

  it("keeps the error alert visible when selectContext rejects", async () => {
    const { authValue } = renderSwitcher({
      selectContext: vi.fn().mockRejectedValue(new Error("Submit failed")),
    });

    const otherItem = await screen.findByRole("menuitem", { name: /riverside cafe/i });
    fireEvent.click(otherItem);

    await waitFor(() => {
      expect(authValue.selectContext).toHaveBeenCalledWith(
        "/api/v1/identity/session/contexts/asg-2/select",
      );
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to switch context. Please try again.",
    );
  });

  it("shows fallback IAM context picker when loading contexts fails", async () => {
    const { authValue } = renderSwitcher({
      listAccessContexts: vi.fn().mockRejectedValue(new Error("Network failure")),
    });

    const pickerItem = await screen.findByRole("menuitem", { name: /open context picker/i });
    fireEvent.click(pickerItem);

    await waitFor(() => {
      expect(authValue.switchContext).toHaveBeenCalledTimes(1);
    });
  });
});
