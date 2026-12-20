import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { StaffRolesLifecycleEvent } from "@/features/staff/types";
import StaffRolesPage from "./staff-roles-page";

const mockEmit = vi.fn();
const mockBreadcrumb = vi.fn();
let mockIsLoading = false;
let mockIsError = false;
let mockHasListLink = true;
let mockHasCreateLink = true;
let mockMerchantId: string | undefined = "mer-1";

vi.mock("@khinemyaezin/seller-ui", () => ({
  usePlatform: () => ({ events: { emit: mockEmit } }),
  useShellBreadcrumb: (label: string) => mockBreadcrumb(label),
}));

vi.mock("@/features/merchant/api/use-root", () => ({
  useMerchantAggregate: () => ({
    isLoading: mockIsLoading,
    isError: mockIsError,
    links: {
      listRoles: mockHasListLink ? { href: "/api/v1/merchants/mer-1/roles" } : undefined,
    },
  }),
}));

vi.mock("@/features/staff/api", () => ({
  useCreateMerchantRoleLink: () => ({
    data: mockHasCreateLink ? { href: "/api/v1/merchants/mer-1/roles" } : undefined,
  }),
}));

vi.mock("@/features/staff/use-current-merchant-id", () => ({
  useCurrentMerchantId: () => mockMerchantId,
}));

vi.mock("./staff-roles-view", () => ({
  StaffRolesView: ({
    listRolesLink,
    createRoleLink,
    onLifecycleEvent,
  }: {
    listRolesLink: { href: string };
    createRoleLink?: { href: string };
    onLifecycleEvent?: (event: StaffRolesLifecycleEvent) => void;
  }) => (
    <div data-testid="staff-roles-view">
      <span>{listRolesLink.href}</span>
      {createRoleLink && <span data-testid="create-role-link">{createRoleLink.href}</span>}
      <button
        type="button"
        onClick={() => onLifecycleEvent?.({ type: "roleRemoved", roleName: "Catalog Editor" })}
      >
        Emit Removed
      </button>
      <button
        type="button"
        onClick={() => onLifecycleEvent?.({ type: "roleRemoveFailed", message: "Role is in use" })}
      >
        Emit Remove Failed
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
    mockHasCreateLink = true;
    mockMerchantId = "mer-1";
  });

  it("renders Permissions header, sets breadcrumb, and maps lifecycle events", () => {
    render(<StaffRolesPage />);

    expect(mockBreadcrumb).toHaveBeenCalledWith("Permissions");
    expect(screen.getByRole("heading", { name: "Permissions" })).toBeInTheDocument();
    expect(screen.getByTestId("staff-roles-view")).toBeInTheDocument();
    expect(screen.getByTestId("create-role-link")).toHaveTextContent(
      "/api/v1/merchants/mer-1/roles",
    );

    fireEvent.click(screen.getByRole("button", { name: "Emit Removed" }));
    expect(mockEmit).toHaveBeenCalledWith("shell:toast:v1", {
      type: "success",
      message: "Removed role Catalog Editor",
      position: "top-center",
    });

    fireEvent.click(screen.getByRole("button", { name: "Emit Remove Failed" }));
    expect(mockEmit).toHaveBeenCalledWith("shell:toast:v1", {
      type: "error",
      message: "Role is in use",
      position: "top-center",
    });
  });

  it("omits createRoleLink when createRole capability is missing", () => {
    mockHasCreateLink = false;

    render(<StaffRolesPage />);

    expect(screen.getByTestId("staff-roles-view")).toBeInTheDocument();
    expect(screen.queryByTestId("create-role-link")).not.toBeInTheDocument();
  });

  it("renders unavailable alert when listRoles capability is missing", () => {
    mockHasListLink = false;

    render(<StaffRolesPage />);

    expect(screen.getByText("Permissions unavailable")).toBeInTheDocument();
    expect(screen.queryByTestId("staff-roles-view")).not.toBeInTheDocument();
  });
});
