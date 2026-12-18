import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { SellerApiLinks, type PageInfo } from "@khinemyaezin/seller-api";
import type { ListRolesRequest, MerchantRoleItem } from "@/features/staff/types";
import { StaffRolesView } from "./staff-roles-view";

let mockRoles: MerchantRoleItem[] = [];
let mockPage: PageInfo | undefined;
let mockIsLoading = false;
let mockIsError = false;
const mockUseMerchantRolesPage = vi.fn();
const mockRemoveMutateAsync = vi.fn();

vi.mock("@/features/staff/api", () => ({
  useMerchantRolesPage: (link: unknown, merchantId: string, filter?: ListRolesRequest) => {
    mockUseMerchantRolesPage(link, merchantId, filter);
    return {
      data: { roles: mockRoles, page: mockPage },
      isLoading: mockIsLoading,
      isError: mockIsError,
    };
  },
  useRemoveRole: () => ({
    mutateAsync: mockRemoveMutateAsync,
    isPending: false,
  }),
}));

describe("StaffRolesView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsLoading = false;
    mockIsError = false;
    mockPage = { number: 0, size: 20, totalElements: 1, totalPages: 1 };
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

  it("renders filter box and New role button in CardHeader when createRoleLink is provided", () => {
    render(
      <MemoryRouter>
        <StaffRolesView
          merchantId="mer-1"
          listRolesLink={{ href: "/api/v1/merchants/mer-1/roles" }}
          createRoleLink={{ href: "/api/v1/merchants/mer-1/roles" }}
        />
      </MemoryRouter>,
    );

    expect(screen.getByPlaceholderText("Search roles...")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "New role" })).toHaveAttribute("href", "/new");
    expect(screen.getByText("Catalog Editor")).toBeInTheDocument();
    expect(screen.getByText("1 permission")).toBeInTheDocument();
    expect(mockUseMerchantRolesPage).toHaveBeenCalledWith(
      { href: "/api/v1/merchants/mer-1/roles" },
      "mer-1",
      { page: 0, size: 20 },
    );
  });

  it("keeps CardHeader filter box and omits New role button when createRoleLink is absent", () => {
    const { container } = render(
      <MemoryRouter>
        <StaffRolesView
          merchantId="mer-1"
          listRolesLink={{ href: "/api/v1/merchants/mer-1/roles" }}
        />
      </MemoryRouter>,
    );

    expect(screen.queryByRole("link", { name: "New role" })).not.toBeInTheDocument();
    expect(container.querySelector('[data-slot="card-header"]')).not.toBeNull();
    expect(screen.getByPlaceholderText("Search roles...")).toBeInTheDocument();
    expect(screen.getByText("Catalog Editor")).toBeInTheDocument();
  });

  it("updates query filter when searching and changing pages", async () => {
    mockPage = { number: 0, size: 20, totalElements: 25, totalPages: 2 };

    render(
      <MemoryRouter>
        <StaffRolesView
          merchantId="mer-1"
          listRolesLink={{ href: "/api/v1/merchants/mer-1/roles" }}
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("link", { name: "2" }));
    expect(mockUseMerchantRolesPage).toHaveBeenLastCalledWith(
      { href: "/api/v1/merchants/mer-1/roles" },
      "mer-1",
      { page: 1, size: 20 },
    );

    fireEvent.change(screen.getByPlaceholderText("Search roles..."), {
      target: { value: "catalog" },
    });

    await waitFor(() => {
      expect(mockUseMerchantRolesPage).toHaveBeenLastCalledWith(
        { href: "/api/v1/merchants/mer-1/roles" },
        "mer-1",
        { name: "catalog", page: 0, size: 20 },
      );
    });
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

  it("removes a role and emits roleRemoved lifecycle event on confirm", async () => {
    mockRemoveMutateAsync.mockResolvedValueOnce(undefined);
    const onLifecycleEvent = vi.fn();
    mockRoles = [
      {
        code: "CATALOG_EDITOR",
        name: "Catalog Editor",
        description: "Manage catalog",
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

    render(
      <MemoryRouter>
        <StaffRolesView
          merchantId="mer-1"
          listRolesLink={{ href: "/api/v1/merchants/mer-1/roles" }}
          onLifecycleEvent={onLifecycleEvent}
        />
      </MemoryRouter>,
    );

    const trigger = screen.getByRole("button", { name: "Actions for Catalog Editor" });
    fireEvent.pointerDown(trigger, { pointerType: "mouse" });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Remove" }));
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
});
