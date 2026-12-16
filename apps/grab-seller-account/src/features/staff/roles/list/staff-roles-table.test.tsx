import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { SellerApiLinks } from "@khinemyaezin/seller-api";
import type { MerchantRoleItem } from "@/features/staff/types";
import { StaffRolesTable } from "./staff-roles-table";

const roles: MerchantRoleItem[] = [
  {
    code: "MERCHANT_ADMIN",
    name: "Merchant Admin",
    description: "Full store administration permissions",
    kind: "SYSTEM",
    active: true,
    assignable: true,
    authorities: ["PRODUCT_READ", "PRODUCT_WRITE"],
  },
  {
    code: "CATALOG_EDITOR",
    name: "Catalog Editor",
    description: "Manage products",
    kind: "CUSTOM",
    active: true,
    assignable: true,
    authorities: ["PRODUCT_READ"],
    _links: {
      [SellerApiLinks.merchantRole.grantAuthority]: {
        href: "/api/v1/merchants/mer-1/roles/CATALOG_EDITOR/authorities/{authorityCode}",
        templated: true,
      },
      [SellerApiLinks.merchantRole.revokeAuthority]: {
        href: "/api/v1/merchants/mer-1/roles/CATALOG_EDITOR/authorities/{authorityCode}",
        templated: true,
      },
    },
  },
];

describe("StaffRolesTable", () => {
  it("renders empty state when there are no roles", () => {
    render(
      <MemoryRouter>
        <StaffRolesTable roles={[]} />
      </MemoryRouter>,
    );

    expect(screen.getByText("No store roles found.")).toBeInTheDocument();
  });

  it("renders roles in table with route links to view or manage permissions", () => {
    render(
      <MemoryRouter>
        <StaffRolesTable roles={roles} />
      </MemoryRouter>,
    );

    expect(screen.getByText("Merchant Admin")).toBeInTheDocument();
    expect(screen.getByText("2 permissions")).toBeInTheDocument();
    expect(screen.getByText("Catalog Editor")).toBeInTheDocument();
    expect(screen.getByText("1 permission")).toBeInTheDocument();

    const viewLink = screen.getByRole("link", { name: "View permissions" });
    expect(viewLink).toHaveAttribute("href", "/MERCHANT_ADMIN");

    const manageLink = screen.getByRole("link", { name: "Manage permissions" });
    expect(manageLink).toHaveAttribute("href", "/CATALOG_EDITOR");
  });
});
