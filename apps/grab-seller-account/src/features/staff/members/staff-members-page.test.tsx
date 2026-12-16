import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { StaffMembersLifecycleEvent } from "@/features/staff/types";
import StaffMembersPage from "./staff-members-page";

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
    if (rel === "listMembers" && mockHasListLink) {
      return { href: "/api/v1/merchants/{merchantId}/members", templated: true };
    }
    if (rel === "inviteMember") {
      return { href: "/api/v1/merchants/{merchantId}/members", templated: true };
    }
    if (rel === "listRoles") {
      return { href: "/api/v1/merchants/{merchantId}/roles", templated: true };
    }
    return undefined;
  },
}));

vi.mock("@/features/staff/use-current-merchant-id", () => ({
  useCurrentMerchantId: () => mockMerchantId,
}));

vi.mock("./staff-members-view", () => ({
  StaffMembersView: ({
    listMembersLink,
    onLifecycleEvent,
  }: {
    listMembersLink: { href: string };
    onLifecycleEvent?: (event: StaffMembersLifecycleEvent) => void;
  }) => (
    <div data-testid="staff-members-view">
      <span>{listMembersLink.href}</span>
      <button
        type="button"
        onClick={() => onLifecycleEvent?.({ type: "invited", email: "alex@grab.test" })}
      >
        Emit Invite
      </button>
    </div>
  ),
}));

describe("StaffMembersPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsLoading = false;
    mockIsError = false;
    mockHasListLink = true;
    mockMerchantType = "THIRD_PARTY";
    mockMerchantId = "mer-1";
  });

  it("renders Members header, expands template link, and maps lifecycle events to shell toasts", () => {
    render(<StaffMembersPage />);

    expect(mockBreadcrumb).toHaveBeenCalledWith("Members");
    expect(screen.getByRole("heading", { name: "Members" })).toBeInTheDocument();
    expect(screen.getByText("/api/v1/merchants/mer-1/members")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Emit Invite" }));
    expect(mockEmit).toHaveBeenCalledWith("shell:toast:v1", {
      type: "success",
      message: "Invitation sent to alex@grab.test",
      position: "top-center",
    });
  });

  it("renders unavailable alert when listMembers capability is missing", () => {
    mockHasListLink = false;

    render(<StaffMembersPage />);

    expect(screen.getByText("Team members unavailable")).toBeInTheDocument();
    expect(screen.queryByTestId("staff-members-view")).not.toBeInTheDocument();
  });

  it("renders unavailable alert for non-3P merchant accounts", () => {
    mockMerchantType = "C2C_SELLER";

    render(<StaffMembersPage />);

    expect(screen.getByText("Team members unavailable")).toBeInTheDocument();
  });
});
