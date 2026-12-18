import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { StaffMembersLifecycleEvent } from "@/features/staff/types";
import StaffMembersPage from "./staff-members-page";

const mockEmit = vi.fn();
const mockBreadcrumb = vi.fn();
let mockIsLoading = false;
let mockIsError = false;
let mockHasListLink = true;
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
      listMembers: mockHasListLink ? { href: "/api/v1/merchants/mer-1/members" } : undefined,
      listRoles: { href: "/api/v1/merchants/mer-1/roles" },
    },
  }),
}));

vi.mock("@/features/staff/api", () => ({
  useCreateMerchantAccessInvitationLink: () => ({
    data: { href: "/api/v1/merchants/mer-1/access-invitations" },
  }),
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
    mockMerchantId = "mer-1";
  });

  it("renders Members header, passes list link, and maps lifecycle events to shell toasts", () => {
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

  it("renders unavailable alert when listMembers capability link is missing", () => {
    mockHasListLink = false;

    render(<StaffMembersPage />);

    expect(screen.getByText("Team members unavailable")).toBeInTheDocument();
    expect(screen.queryByTestId("staff-members-view")).not.toBeInTheDocument();
  });

  it("renders unavailable alert when current merchantId is missing", () => {
    mockMerchantId = undefined;

    render(<StaffMembersPage />);

    expect(screen.getByText("Team members unavailable")).toBeInTheDocument();
    expect(screen.queryByTestId("staff-members-view")).not.toBeInTheDocument();
  });
});
