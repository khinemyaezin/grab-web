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

describe("AdminSidebar staff navigation gating", () => {
  it("shows Team & Staff for THIRD_PARTY users with ACCESS_ASSIGNMENT_READ", () => {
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

    expect(screen.getByText("Team & Staff")).toBeInTheDocument();
  });

  it("hides Team & Staff for C2C_SELLER accounts", () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: "u2",
        email: "c2c@test.com",
        name: "Casual",
        merchantType: "C2C_SELLER",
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

    expect(screen.queryByText("Team & Staff")).not.toBeInTheDocument();
  });
});
