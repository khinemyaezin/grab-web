import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import type { MerchantRoleItem } from "@/features/staff/types";
import { StaffRolesView } from "./staff-roles-view";

let mockRoles: MerchantRoleItem[] = [];
let mockIsLoading = false;
let mockIsError = false;

vi.mock("@/features/staff/api", () => ({
  useMerchantRoles: () => ({
    data: mockRoles,
    isLoading: mockIsLoading,
    isError: mockIsError,
  }),
}));

describe("StaffRolesView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsLoading = false;
    mockIsError = false;
    mockRoles = [
      {
        code: "CATALOG_EDITOR",
        name: "Catalog Editor",
        description: "Manage catalog",
        kind: "CUSTOM",
        active: true,
        assignable: true,
        authorities: ["PRODUCT_READ"],
      },
    ];
  });

  it("renders New role button in CardHeader when createRoleLink is provided", () => {
    render(
      <MemoryRouter>
        <StaffRolesView
          merchantId="mer-1"
          listRolesLink={{ href: "/api/v1/merchants/mer-1/roles" }}
          createRoleLink={{ href: "/api/v1/merchants/mer-1/roles" }}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole("link", { name: "New role" })).toHaveAttribute("href", "/new");
    expect(screen.getByText("Catalog Editor")).toBeInTheDocument();
    expect(screen.getByText("1 permission")).toBeInTheDocument();
  });

  it("omits CardHeader and New role button when createRoleLink is absent", () => {
    const { container } = render(
      <MemoryRouter>
        <StaffRolesView
          merchantId="mer-1"
          listRolesLink={{ href: "/api/v1/merchants/mer-1/roles" }}
        />
      </MemoryRouter>,
    );

    expect(screen.queryByRole("link", { name: "New role" })).not.toBeInTheDocument();
    expect(container.querySelector('[data-slot="card-header"]')).toBeNull();
    expect(screen.getByText("Catalog Editor")).toBeInTheDocument();
  });

  it("renders error state when roles query fails", () => {
    mockIsError = true;

    render(
      <MemoryRouter>
        <StaffRolesView
          merchantId="mer-1"
          listRolesLink={{ href: "/api/v1/merchants/mer-1/roles" }}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("Failed to load store roles and permissions.")).toBeInTheDocument();
  });
});
