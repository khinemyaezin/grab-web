import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import type { AuthorityOptionItem, StaffRolesLifecycleEvent } from "@/features/staff/types";
import RoleNewPage from "./role-new-page";

const mockEmit = vi.fn();
const mockBreadcrumb = vi.fn();
const mockNavigate = vi.fn();
let mockIsLoading = false;
let mockIsError = false;
let mockHasCreateLink = true;
let mockAuthorities: AuthorityOptionItem[] = [
  {
    code: "PRODUCT_READ",
    moduleKey: "catalog",
    name: "Read products",
    description: "View product catalog",
  },
];
let mockMerchantId: string | undefined = "mer-1";

vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("@khinemyaezin/seller-ui", () => ({
  usePlatform: () => ({ events: { emit: mockEmit } }),
  useShellBreadcrumb: (label: string) => mockBreadcrumb(label),
}));

vi.mock("@/features/merchant/api/use-root", () => ({
  useMerchantAggregate: () => ({
    isLoading: mockIsLoading,
    isError: mockIsError,
    links: {
      listRoles: { href: "/api/v1/merchants/mer-1/roles" },
    },
  }),
}));

vi.mock("@/features/staff/api", () => ({
  useCreateMerchantRoleLink: () => ({
    data: mockHasCreateLink ? { href: "/api/v1/merchants/mer-1/roles" } : undefined,
    isLoading: false,
    isError: false,
  }),
  useAssignableAuthoritiesLink: () => ({
    data: { href: "/api/v1/merchants/mer-1/roles/authorities" },
    isLoading: false,
    isError: false,
  }),
  useAssignableAuthorities: () => ({
    data: mockAuthorities,
    isLoading: false,
    isError: false,
  }),
}));

vi.mock("@/features/staff/use-current-merchant-id", () => ({
  useCurrentMerchantId: () => mockMerchantId,
}));

vi.mock("./role-new-form", () => ({
  RoleNewForm: ({
    createRoleLink,
    authorities,
    onLifecycleEvent,
  }: {
    createRoleLink: { href: string };
    authorities: AuthorityOptionItem[];
    onLifecycleEvent?: (event: StaffRolesLifecycleEvent) => void;
  }) => (
    <div data-testid="role-new-form">
      <span>{createRoleLink.href}</span>
      <span>{authorities.length} authorities</span>
      <button
        type="button"
        onClick={() =>
          onLifecycleEvent?.({
            type: "roleCreated",
            roleCode: "CATALOG_MANAGER",
            roleName: "Catalog Manager",
          })
        }
      >
        Emit Role Created
      </button>
      <button
        type="button"
        onClick={() =>
          onLifecycleEvent?.({ type: "roleCreateFailed", message: "Duplicate role code" })
        }
      >
        Emit Role Failed
      </button>
    </div>
  ),
}));

describe("RoleNewPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsLoading = false;
    mockIsError = false;
    mockHasCreateLink = true;
    mockAuthorities = [
      {
        code: "PRODUCT_READ",
        moduleKey: "catalog",
        name: "Read products",
        description: "View product catalog",
      },
    ];
    mockMerchantId = "mer-1";
  });

  it("renders header and RoleNewForm directly and maps lifecycle events to toasts and navigation", () => {
    render(
      <MemoryRouter>
        <RoleNewPage />
      </MemoryRouter>,
    );

    expect(mockBreadcrumb).toHaveBeenCalledWith("Create role");
    expect(screen.getByRole("heading", { name: "Create custom role" })).toBeInTheDocument();
    expect(screen.getByText("/api/v1/merchants/mer-1/roles")).toBeInTheDocument();
    expect(screen.getByText("1 authorities")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Emit Role Created" }));
    expect(mockEmit).toHaveBeenCalledWith("shell:toast:v1", {
      type: "success",
      message: "Created role Catalog Manager",
      position: "top-center",
    });
    expect(mockNavigate).toHaveBeenCalledWith("..");

    fireEvent.click(screen.getByRole("button", { name: "Emit Role Failed" }));
    expect(mockEmit).toHaveBeenCalledWith("shell:toast:v1", {
      type: "error",
      message: "Duplicate role code",
      position: "top-center",
    });
  });

  it("renders unavailable alert when createRole capability is missing", () => {
    mockHasCreateLink = false;

    render(
      <MemoryRouter>
        <RoleNewPage />
      </MemoryRouter>,
    );

    expect(screen.getByText("Role creation unavailable")).toBeInTheDocument();
    expect(screen.queryByTestId("role-new-form")).not.toBeInTheDocument();
  });

  it("renders empty alert when no assignable authorities exist", () => {
    mockAuthorities = [];

    render(
      <MemoryRouter>
        <RoleNewPage />
      </MemoryRouter>,
    );

    expect(screen.getByText("No assignable permissions")).toBeInTheDocument();
    expect(screen.queryByTestId("role-new-form")).not.toBeInTheDocument();
  });
});
