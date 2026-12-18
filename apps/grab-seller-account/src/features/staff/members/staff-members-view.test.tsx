import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { SellerApiLinks } from "@khinemyaezin/seller-api";
import type { MerchantMemberItem, MerchantRoleItem } from "@/features/staff/types";
import { StaffMembersView } from "./staff-members-view";

beforeAll(() => {
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = vi.fn();
  }
});

const mockInviteMutateAsync = vi.fn();
const mockUpdateRoleMutateAsync = vi.fn();
const mockRemoveMutateAsync = vi.fn();

let mockMembers: MerchantMemberItem[] = [];
let mockRoles: MerchantRoleItem[] = [];

vi.mock("@/features/staff/api", () => ({
  useMerchantMembers: () => ({
    data: mockMembers,
    isLoading: false,
    isError: false,
  }),
  useMerchantRoles: () => ({
    data: mockRoles,
    isLoading: false,
    isError: false,
  }),
  useInviteMember: () => ({
    mutateAsync: mockInviteMutateAsync,
    isPending: false,
  }),
  useUpdateMemberRole: () => ({
    mutateAsync: mockUpdateRoleMutateAsync,
    isPending: false,
  }),
  useRemoveMember: () => ({
    mutateAsync: mockRemoveMutateAsync,
    isPending: false,
  }),
}));

describe("StaffMembersView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRoles = [
      {
        code: "CATALOG_EDITOR",
        name: "Catalog Editor",
        description: null,
        kind: "CUSTOM",
        active: true,
        assignable: true,
        authorities: ["PRODUCT_READ"],
      },
      {
        code: "MERCHANT_ADMIN",
        name: "Merchant Admin",
        description: null,
        kind: "SYSTEM",
        active: true,
        assignable: true,
        authorities: ["PRODUCT_READ", "PRODUCT_WRITE"],
      },
    ];
    mockMembers = [
      {
        memberId: "mem-1",
        merchantId: "mer-1",
        userId: "usr-1",
        email: "alice@store.test",
        role: "CATALOG_EDITOR",
        status: "ACTIVE",
        invitedBy: "usr-owner",
        invitationExpiresAt: null,
        joinedAt: "2026-12-01T00:00:00Z",
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-01T00:00:00Z",
        version: 1,
        _links: {
          [SellerApiLinks.merchantMember.updateRole]: {
            href: "/api/v1/merchants/mer-1/members/mem-1/role",
          },
          [SellerApiLinks.merchantMember.removeMember]: {
            href: "/api/v1/merchants/mer-1/members/mem-1",
          },
        },
      },
    ];
  });

  it("filters members by search term and opens Invite dialog when invite link is available", async () => {
    mockInviteMutateAsync.mockResolvedValueOnce({ memberId: "mem-2" });
    const onLifecycleEvent = vi.fn();

    render(
      <StaffMembersView
        merchantId="mer-1"
        listMembersLink={{ href: "/api/v1/merchants/mer-1/members" }}
        inviteMemberLink={{ href: "/api/v1/merchants/mer-1/members" }}
        listRolesLink={{ href: "/api/v1/merchants/mer-1/roles" }}
        onLifecycleEvent={onLifecycleEvent}
      />,
    );

    expect(screen.getByText("alice@store.test")).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("Filter by email or role..."), {
      target: { value: "nobody" },
    });
    await waitFor(() => {
      expect(screen.getByText("No matching team members found.")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Invite" }));
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "bob@store.test" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send invitation" }));

    await waitFor(() => {
      expect(mockInviteMutateAsync).toHaveBeenCalledWith({
        link: { href: "/api/v1/merchants/mer-1/members" },
        request: {
          email: "bob@store.test",
          role: "CATALOG_EDITOR",
        },
      });
      expect(onLifecycleEvent).toHaveBeenCalledWith({
        type: "invited",
        email: "bob@store.test",
      });
    });
  });

  it("opens UpdateMemberRoleDialog from row dropdown menu and updates role", async () => {
    mockUpdateRoleMutateAsync.mockResolvedValueOnce({
      ...mockMembers[0],
      role: "MERCHANT_ADMIN",
    });
    const onLifecycleEvent = vi.fn();

    render(
      <StaffMembersView
        merchantId="mer-1"
        listMembersLink={{ href: "/api/v1/merchants/mer-1/members" }}
        listRolesLink={{ href: "/api/v1/merchants/mer-1/roles" }}
        onLifecycleEvent={onLifecycleEvent}
      />,
    );

    const actionsTrigger = screen.getByRole("button", { name: "Actions for alice@store.test" });
    fireEvent.pointerDown(actionsTrigger, { pointerType: "mouse" });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Change role" }));

    expect(await screen.findByText("Change member role")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("combobox", { name: "Store role" }));
    fireEvent.click(
      await screen.findByRole("option", { name: "Merchant Admin (MERCHANT_ADMIN)" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Save role" }));

    await waitFor(() => {
      expect(mockUpdateRoleMutateAsync).toHaveBeenCalledWith({
        link: { href: "/api/v1/merchants/mer-1/members/mem-1/role" },
        request: { role: "MERCHANT_ADMIN" },
      });
      expect(onLifecycleEvent).toHaveBeenCalledWith({
        type: "roleUpdated",
        memberLabel: "alice@store.test",
      });
    });
  });

  it("hides Invite button when inviteMemberLink is omitted", () => {
    render(
      <StaffMembersView
        merchantId="mer-1"
        listMembersLink={{ href: "/api/v1/merchants/mer-1/members" }}
      />,
    );

    expect(screen.queryByRole("button", { name: "Invite" })).not.toBeInTheDocument();
  });
});
