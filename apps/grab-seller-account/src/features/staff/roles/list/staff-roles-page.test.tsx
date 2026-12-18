import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import StaffRolesPage from "./staff-roles-page";

const mockBreadcrumb = vi.fn();
let mockIsLoading = false;
let mockIsError = false;
let mockHasListLink = true;
let mockHasCreateLink = true;
let mockMerchantId: string | undefined = "mer-1";

vi.mock("@khinemyaezin/seller-ui", () => ({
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
  }: {
    listRolesLink: { href: string };
    createRoleLink?: { href: string };
  }) => (
    <div data-testid="staff-roles-view">
      <span>{listRolesLink.href}</span>
      {createRoleLink && <span data-testid="create-role-link">{createRoleLink.href}</span>}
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

  it("renders Permissions header, sets breadcrumb, and passes list and create links to StaffRolesView", () => {
    render(<StaffRolesPage />);

    expect(mockBreadcrumb).toHaveBeenCalledWith("Permissions");
    expect(screen.getByRole("heading", { name: "Permissions" })).toBeInTheDocument();
    expect(screen.getByTestId("staff-roles-view")).toBeInTheDocument();
    expect(screen.getByTestId("create-role-link")).toHaveTextContent(
      "/api/v1/merchants/mer-1/roles",
    );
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
