import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import type { StaffRolesLifecycleEvent } from "@/features/staff/types";
import RoleEditPage from "./role-edit-page";

const mockEmit = vi.fn();
const mockSubscribe = vi.fn(() => vi.fn());
const mockBreadcrumb = vi.fn();
let mockIsLoading = false;
let mockIsError = false;
let mockHasListLink = true;
let mockMerchantType: string | null = "THIRD_PARTY";
let mockMerchantId: string | undefined = "mer-1";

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
    if (rel === "listRoles" && mockHasListLink) {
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

vi.mock("./role-edit-view", () => ({
  RoleEditView: ({
    roleCode,
    listRolesLink,
    onLifecycleEvent,
  }: {
    roleCode: string;
    listRolesLink: { href: string };
    onLifecycleEvent?: (event: StaffRolesLifecycleEvent) => void;
  }) => (
    <div data-testid="role-edit-view">
      <span>{roleCode}</span>
      <span>{listRolesLink.href}</span>
      <button
        type="button"
        onClick={() => onLifecycleEvent?.({ type: "titleResolved", title: "Catalog Editor" })}
      >
        Resolve Title
      </button>
      <button
        type="button"
        onClick={() =>
          onLifecycleEvent?.({ type: "authorityUpdated", roleName: "Catalog Editor" })
        }
      >
        Emit Updated
      </button>
      <button
        type="button"
        onClick={() =>
          onLifecycleEvent?.({ type: "authorityUpdateFailed", message: "Forbidden" })
        }
      >
        Emit Failed
      </button>
    </div>
  ),
}));

describe("RoleEditPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsLoading = false;
    mockIsError = false;
    mockHasListLink = true;
    mockMerchantType = "THIRD_PARTY";
    mockMerchantId = "mer-1";
  });

  it("renders RoleEditView with route roleCode and maps lifecycle events", () => {
    render(
      <MemoryRouter initialEntries={["/permissions/CATALOG_EDITOR"]}>
        <Routes>
          <Route path="/permissions/:roleCode" element={<RoleEditPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText("CATALOG_EDITOR")).toBeInTheDocument();
    expect(screen.getByText("/api/v1/merchants/mer-1/roles")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Resolve Title" }));
    expect(mockBreadcrumb).toHaveBeenLastCalledWith("Catalog Editor");

    fireEvent.click(screen.getByRole("button", { name: "Emit Updated" }));
    expect(mockEmit).toHaveBeenCalledWith("shell:toast:v1", {
      type: "success",
      message: "Updated permissions for Catalog Editor",
      position: "top-center",
    });

    fireEvent.click(screen.getByRole("button", { name: "Emit Failed" }));
    expect(mockEmit).toHaveBeenCalledWith("shell:toast:v1", {
      type: "error",
      message: "Forbidden",
      position: "top-center",
    });
  });

  it("renders unavailable alert when listRoles capability is missing", () => {
    mockHasListLink = false;

    render(
      <MemoryRouter initialEntries={["/permissions/CATALOG_EDITOR"]}>
        <Routes>
          <Route path="/permissions/:roleCode" element={<RoleEditPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText("Role unavailable")).toBeInTheDocument();
    expect(screen.queryByTestId("role-edit-view")).not.toBeInTheDocument();
  });
});
