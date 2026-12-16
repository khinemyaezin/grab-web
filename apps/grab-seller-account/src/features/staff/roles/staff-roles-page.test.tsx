import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { StaffRolesLifecycleEvent } from "@/features/staff/types";
import StaffRolesPage from "./staff-roles-page";

const mockEmit = vi.fn();
const mockBreadcrumb = vi.fn();
let mockIsLoading = false;
let mockIsError = false;
let mockHasListLink = true;
let mockMerchantType: string | null = "THIRD_PARTY";
let mockMerchantId: string | undefined = "mer-1";

vi.mock("@khinemyaezin/seller-ui", () => ({
  usePlatform: () => ({ events: { emit: mockEmit } }),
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
    if (rel === "listRoles" && mockHasListLink) {
      return { href: "/api/v1/merchants/{merchantId}/roles", templated: true };
    }
    if (rel === "createRole") {
      return { href: "/api/v1/merchants/{merchantId}/roles", templated: true };
    }
    if (rel === "listAssignableAuthorities") {
      return { href: "/api/v1/merchants/{merchantId}/authorities", templated: true };
    }
    return undefined;
  },
}));

vi.mock("@/features/staff/use-current-merchant-id", () => ({
  useCurrentMerchantId: () => mockMerchantId,
}));

vi.mock("./staff-roles-view", () => ({
  StaffRolesView: ({
    listRolesLink,
    onLifecycleEvent,
  }: {
    listRolesLink: { href: string };
    onLifecycleEvent?: (event: StaffRolesLifecycleEvent) => void;
  }) => (
    <div data-testid="staff-roles-view">
      <span>{listRolesLink.href}</span>
      <button
        type="button"
        onClick={() => onLifecycleEvent?.({ type: "roleCreated", roleName: "Catalog Manager" })}
      >
        Emit Role Created
      </button>
    </div>
  ),
}));

describe("StaffRolesPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsLoading = false;
    mockIsError = false;
    mockHasListLink = true;
    mockMerchantType = "THIRD_PARTY";
    mockMerchantId = "mer-1";
  });

  it("renders Permissions header, expands template link, and maps lifecycle events to shell toasts", () => {
    render(<StaffRolesPage />);

    expect(mockBreadcrumb).toHaveBeenCalledWith("Permissions");
    expect(screen.getByRole("heading", { name: "Permissions" })).toBeInTheDocument();
    expect(screen.getByText("/api/v1/merchants/mer-1/roles")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Emit Role Created" }));
    expect(mockEmit).toHaveBeenCalledWith("shell:toast:v1", {
      type: "success",
      message: "Created role Catalog Manager",
      position: "top-center",
    });
  });

  it("renders unavailable alert when listRoles capability is missing", () => {
    mockHasListLink = false;

    render(<StaffRolesPage />);

    expect(screen.getByText("Permissions unavailable")).toBeInTheDocument();
    expect(screen.queryByTestId("staff-roles-view")).not.toBeInTheDocument();
  });
});
