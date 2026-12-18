import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { SidebarProvider } from "@khinemyaezin/seller-ui/components/sidebar";
import { TooltipProvider } from "@khinemyaezin/seller-ui/components/tooltip";
import { AdminSidebar } from "./AdminSidebar";

const mockUseAuth = vi.fn();

vi.mock("../app/AuthContext", () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock("./UserMenu", () => ({
  UserMenu: () => <div data-testid="user-menu" />,
}));

describe("AdminSidebar navigation", () => {
  it("renders core menu sections including Team & Staff for authenticated users", () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: "u1",
        email: "owner@biz.test",
        name: "Owner",
        merchantType: "THIRD_PARTY",
      },
      permissions: ["ACCESS_ASSIGNMENT_READ"],
      logout: vi.fn(),
    });

    render(
      <MemoryRouter>
        <TooltipProvider>
          <SidebarProvider>
            <AdminSidebar />
          </SidebarProvider>
        </TooltipProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText("Catalog")).toBeInTheDocument();
    expect(screen.getByText("Inventory")).toBeInTheDocument();
    expect(screen.getByText("Storefronts")).toBeInTheDocument();
    expect(screen.getByText("Team & Staff")).toBeInTheDocument();
    expect(screen.getByTestId("user-menu")).toBeInTheDocument();
  });

  it("renders Team & Staff navigation without client-side merchantType gating", () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: "u2",
        email: "c2c@test.com",
        name: "Casual",
        merchantType: "C2C_SELLER",
      },
      permissions: [],
      logout: vi.fn(),
    });

    render(
      <MemoryRouter>
        <TooltipProvider>
          <SidebarProvider>
            <AdminSidebar />
          </SidebarProvider>
        </TooltipProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText("Team & Staff")).toBeInTheDocument();
  });
});
