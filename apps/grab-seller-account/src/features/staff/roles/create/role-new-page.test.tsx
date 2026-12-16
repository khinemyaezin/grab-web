import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import type { StaffRolesLifecycleEvent } from "@/features/staff/types";
import RoleNewPage from "./role-new-page";

const mockEmit = vi.fn();
const mockSubscribe = vi.fn(() => vi.fn());
const mockBreadcrumb = vi.fn();
const mockNavigate = vi.fn();
let mockIsLoading = false;
let mockIsError = false;
let mockHasCreateLink = true;
let mockMerchantType: string | null = "THIRD_PARTY";
let mockMerchantId: string | undefined = "mer-1";

vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("@khinemyaezin/seller-ui", () => ({
  usePlatform: () => ({ events: { emit: mockEmit, subscribe: mockSubscribe } }),
  useShellBreadcrumb: (label: string) => mockBreadcrumb(label),
  useSessionSnapshot: () =>
    mockMerchantType
      ? {
          status: "authenticated",
          user: { merchantType: mockMerchantType },
          roles: [],
          permissions: [],
        }
      : { status: "anonymous" },
}));

vi.mock("@/features/merchant/api/use-root", () => ({
  useRoot: () => ({ isLoading: mockIsLoading, isError: mockIsError }),
  useMerchantLink: (rel: string) => {
    if (rel === "createRole" && mockHasCreateLink) {
      return { href: "/api/v1/merchants/{merchantId}/roles", templated: true };
    }
    if (rel === "listAssignableAuthorities") {
      return { href: "/api/v1/merchants/{merchantId}/roles/authorities", templated: true };
    }
    return undefined;
  },
}));

vi.mock("@/features/staff/use-current-merchant-id", () => ({
  useCurrentMerchantId: () => mockMerchantId,
}));

vi.mock("./role-new-view", () => ({
  RoleNewView: ({
    createRoleLink,
    listAuthoritiesLink,
    onLifecycleEvent,
  }: {
    createRoleLink: { href: string };
    listAuthoritiesLink: { href: string };
    onLifecycleEvent?: (event: StaffRolesLifecycleEvent) => void;
  }) => (
    <div data-testid="role-new-view">
      <span>{createRoleLink.href}</span>
      <span>{listAuthoritiesLink.href}</span>
      <button
        type="button"
        onClick={() => onLifecycleEvent?.({ type: "roleCreated", roleName: "Catalog Manager" })}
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
    mockMerchantType = "THIRD_PARTY";
    mockMerchantId = "mer-1";
  });

  it("renders header, expands links for RoleNewView, and maps lifecycle events to toasts and navigation", () => {
    render(
      <MemoryRouter>
        <RoleNewPage />
      </MemoryRouter>,
    );

    expect(mockBreadcrumb).toHaveBeenCalledWith("Create role");
    expect(screen.getByRole("heading", { name: "Create custom role" })).toBeInTheDocument();
    expect(screen.getByText("/api/v1/merchants/mer-1/roles")).toBeInTheDocument();
    expect(screen.getByText("/api/v1/merchants/mer-1/roles/authorities")).toBeInTheDocument();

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
    expect(screen.queryByTestId("role-new-view")).not.toBeInTheDocument();
  });
});
