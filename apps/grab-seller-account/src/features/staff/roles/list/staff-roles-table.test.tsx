import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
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
    active: false,
    assignable: true,
    authorities: ["PRODUCT_READ"],
    _links: {
      [SellerApiLinks.merchantRole.updateRole]: {
        href: "/api/v1/merchants/mer-1/roles/CATALOG_EDITOR",
      },
      [SellerApiLinks.merchantRole.removeRole]: {
        href: "/api/v1/merchants/mer-1/roles/CATALOG_EDITOR",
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

  it("renders roles with dropdown menu actions and confirms removal when removeRole link is present", async () => {
    const onRemoveRole = vi.fn().mockResolvedValue(undefined);

    render(
      <MemoryRouter>
        <StaffRolesTable roles={roles} onRemoveRole={onRemoveRole} />
      </MemoryRouter>,
    );

    expect(screen.getByText("Merchant Admin")).toBeInTheDocument();
    expect(screen.getByText("2 permissions")).toBeInTheDocument();
    expect(screen.getByText("Catalog Editor")).toBeInTheDocument();
    expect(screen.getByText("Inactive")).toBeInTheDocument();
    expect(screen.getByText("1 permission")).toBeInTheDocument();

    const adminTrigger = screen.getByRole("button", { name: "Actions for Merchant Admin" });
    fireEvent.pointerDown(adminTrigger, { pointerType: "mouse" });
    const viewItem = await screen.findByRole("menuitem", { name: "Manage" });
    expect(viewItem).toHaveAttribute("href", "/MERCHANT_ADMIN");
    expect(screen.queryByRole("menuitem", { name: "Remove" })).not.toBeInTheDocument();
    fireEvent.keyDown(viewItem, { key: "Escape" });

    const editorTrigger = screen.getByRole("button", { name: "Actions for Catalog Editor" });
    fireEvent.pointerDown(editorTrigger, { pointerType: "mouse" });
    const manageItem = await screen.findByRole("menuitem", { name: "Manage" });
    expect(manageItem).toHaveAttribute("href", "/CATALOG_EDITOR");

    const removeItem = await screen.findByRole("menuitem", { name: "Remove" });
    fireEvent.click(removeItem);

    fireEvent.click(await screen.findByRole("button", { name: "Confirm" }));
    expect(onRemoveRole).toHaveBeenCalledWith(
      { href: "/api/v1/merchants/mer-1/roles/CATALOG_EDITOR" },
      roles[1],
    );
  });

  it("renders pagination footer and invokes onPageChange when totalPages > 1", () => {
    const onPageChange = vi.fn();

    render(
      <MemoryRouter>
        <StaffRolesTable
          roles={roles}
          page={{ number: 0, size: 2, totalElements: 5, totalPages: 3 }}
          onPageChange={onPageChange}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("Showing 1 - 2 of 5 roles")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: "2" }));
    expect(onPageChange).toHaveBeenCalledWith(1);
  });
});
