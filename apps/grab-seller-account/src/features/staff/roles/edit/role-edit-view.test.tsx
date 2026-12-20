import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { SellerApiLinks } from "@khinemyaezin/seller-api";
import type { AuthorityOptionItem, MerchantRoleItem } from "@/features/staff/types";
import { RoleEditView } from "./role-edit-view";

let mockRoles: MerchantRoleItem[] = [];
let mockAuthorities: AuthorityOptionItem[] = [];
let mockRolesLoading = false;
let mockRolesError = false;
const mockRemoveMutateAsync = vi.fn();

vi.mock("@/features/staff/api", () => ({
  useMerchantRoles: () => ({
    data: mockRoles,
    isLoading: mockRolesLoading,
    isError: mockRolesError,
  }),
  useAssignableAuthorities: () => ({
    data: mockAuthorities,
    isLoading: false,
    isError: false,
  }),
  useRemoveRole: () => ({
    mutateAsync: mockRemoveMutateAsync,
    isPending: false,
  }),
}));

vi.mock("./role-edit-form", () => ({
  RoleEditForm: ({ role }: { role: MerchantRoleItem }) => (
    <div data-testid="role-edit-form">{role.code}</div>
  ),
}));

describe("RoleEditView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRolesLoading = false;
    mockRolesError = false;
    mockAuthorities = [
      {
        code: "PRODUCT_READ",
        moduleKey: "catalog",
        name: "Read products",
        description: null,
      },
    ];
    mockRoles = [
      {
        code: "CATALOG_EDITOR",
        name: "Catalog Editor",
        description: "Manage products",
        kind: "CUSTOM",
        active: true,
        assignable: true,
        authorities: ["PRODUCT_READ"],
        _links: {
          [SellerApiLinks.merchantRole.removeRole]: {
            href: "/api/v1/merchants/mer-1/roles/CATALOG_EDITOR",
          },
        },
      },
    ];
  });

  it("renders dynamic role header, notifies titleResolved, and mounts RoleEditForm", () => {
    const onLifecycleEvent = vi.fn();

    render(
      <MemoryRouter>
        <RoleEditView
          merchantId="mer-1"
          roleCode="CATALOG_EDITOR"
          listRolesLink={{ href: "/api/v1/merchants/mer-1/roles" }}
          onLifecycleEvent={onLifecycleEvent}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: "Catalog Editor" })).toBeInTheDocument();
    expect(screen.getByText("Manage products")).toBeInTheDocument();
    expect(screen.getByTestId("role-edit-form")).toHaveTextContent("CATALOG_EDITOR");
    expect(screen.getByRole("button", { name: "Remove" })).toBeInTheDocument();
    expect(onLifecycleEvent).toHaveBeenCalledWith({
      type: "titleResolved",
      title: "Catalog Editor",
    });
  });

  it("confirms and removes the role when removeRole link is present", async () => {
    mockRemoveMutateAsync.mockResolvedValueOnce(undefined);
    const onLifecycleEvent = vi.fn();

    render(
      <MemoryRouter>
        <RoleEditView
          merchantId="mer-1"
          roleCode="CATALOG_EDITOR"
          listRolesLink={{ href: "/api/v1/merchants/mer-1/roles" }}
          onLifecycleEvent={onLifecycleEvent}
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    fireEvent.click(await screen.findByRole("button", { name: "Confirm" }));

    await waitFor(() => {
      expect(mockRemoveMutateAsync).toHaveBeenCalledWith({
        link: { href: "/api/v1/merchants/mer-1/roles/CATALOG_EDITOR" },
      });
      expect(onLifecycleEvent).toHaveBeenCalledWith({
        type: "roleRemoved",
        roleName: "Catalog Editor",
      });
    });
  });

  it("renders Role not found alert when roleCode is absent from loaded roles", () => {
    render(
      <MemoryRouter>
        <RoleEditView
          merchantId="mer-1"
          roleCode="UNKNOWN_ROLE"
          listRolesLink={{ href: "/api/v1/merchants/mer-1/roles" }}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("Role not found")).toBeInTheDocument();
    expect(screen.queryByTestId("role-edit-form")).not.toBeInTheDocument();
  });
});
