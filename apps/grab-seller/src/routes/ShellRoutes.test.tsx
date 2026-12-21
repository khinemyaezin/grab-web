import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { MemoryRouter } from "react-router";
import { ShellRoutes } from "./ShellRoutes";

const mockUseAuth = vi.fn();

vi.mock("../app/AuthContext", () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock("../components/DashboardLayout", async () => {
  const { Outlet } = await vi.importActual<typeof import("react-router")>("react-router");
  return {
    DashboardLayout: () => (
      <div data-testid="dashboard-layout">
        <Outlet />
      </div>
    ),
  };
});

vi.mock("../components/SimpleLayout", async () => {
  const { Outlet } = await vi.importActual<typeof import("react-router")>("react-router");
  return {
    SimpleLayout: () => (
      <div data-testid="simple-layout">
        <Outlet />
      </div>
    ),
  };
});

vi.mock("../pages/DashboardPage", () => ({
  default: () => <div>Dashboard Page</div>,
}));

vi.mock("./account", () => ({
  AccountRemote: () => <div data-testid="account-remote">Onboarding Remote</div>,
  StaffRemote: () => <div data-testid="staff-remote">Staff Remote</div>,
  StorefrontRemote: () => <div>Storefront Remote</div>,
}));

vi.mock("./catalog", () => ({
  CatalogRemote: () => <div>Catalog Remote</div>,
}));

vi.mock("./inventory", () => ({
  InventoryDashboardRemote: () => <div>Inventory Dashboard</div>,
  InventoryLocationsRemote: () => <div>Inventory Locations</div>,
  InventoryStockRemote: () => <div>Inventory Stock</div>,
}));

vi.mock("./auth", () => ({
  LoginErrorPage: () => <div data-testid="login-error">Login Error</div>,
  LoginRedirectPage: () => <div data-testid="login-redirect">Login Redirect</div>,
}));

describe("ShellRoutes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks anonymous access to /onboarding and redirects to login", () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
    });

    render(
      <MemoryRouter initialEntries={["/onboarding"]}>
        <ShellRoutes />
      </MemoryRouter>,
    );

    expect(screen.queryByTestId("account-remote")).not.toBeInTheDocument();
    expect(screen.getByTestId("login-redirect")).toBeInTheDocument();
  });

  it("renders AccountRemote inside /onboarding when authenticated", () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
    });

    render(
      <MemoryRouter initialEntries={["/onboarding"]}>
        <ShellRoutes />
      </MemoryRouter>,
    );

    expect(screen.getByTestId("account-remote")).toBeInTheDocument();
  });

  it("renders LoginErrorPage publicly on /login/error without redirecting to login", () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
    });

    render(
      <MemoryRouter initialEntries={["/login/error?reason=expired"]}>
        <ShellRoutes />
      </MemoryRouter>,
    );

    expect(screen.getByTestId("login-error")).toBeInTheDocument();
    expect(screen.queryByTestId("login-redirect")).not.toBeInTheDocument();
  });

  it("renders NotFoundPage for unknown authenticated routes instead of login redirect loop", () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
    });

    render(
      <MemoryRouter initialEntries={["/unknown-path"]}>
        <ShellRoutes />
      </MemoryRouter>,
    );

    expect(screen.getByText("Page not found")).toBeInTheDocument();
    expect(screen.queryByTestId("login-redirect")).not.toBeInTheDocument();
  });
});
