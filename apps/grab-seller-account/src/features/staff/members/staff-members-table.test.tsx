import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { SellerApiLinks } from "@khinemyaezin/seller-api";
import type { MerchantMemberItem, MerchantRoleItem } from "@/features/staff/types";
import { StaffMembersTable } from "./staff-members-table";

const roles: MerchantRoleItem[] = [
  {
    code: "MERCHANT_ADMIN",
    name: "Merchant Admin",
    description: null,
    kind: "SYSTEM",
    active: true,
    assignable: true,
    authorities: [],
  },
  {
    code: "CATALOG_EDITOR",
    name: "Catalog Editor",
    description: null,
    kind: "CUSTOM",
    active: true,
    assignable: true,
    authorities: [],
  },
];

describe("StaffMembersTable", () => {
  it("renders role badges without inline select and exposes HATEOAS-gated actions in a dropdown menu", async () => {
    const soleAdmin: MerchantMemberItem = {
      memberId: "mem-1",
      merchantId: "mer-1",
      userId: "usr-1",
      email: "owner@grab.test",
      role: "MERCHANT_ADMIN",
      status: "ACTIVE",
      invitedBy: "usr-1",
      invitationExpiresAt: null,
      joinedAt: "2026-12-01T00:00:00Z",
      createdAt: "2026-12-01T00:00:00Z",
      updatedAt: "2026-12-01T00:00:00Z",
      version: 0,
      _links: {
        [SellerApiLinks.merchantMember.updateRole]: {
          href: "/api/v1/merchants/mer-1/members/mem-1/role",
        },
        [SellerApiLinks.merchantMember.removeMember]: {
          href: "/api/v1/merchants/mer-1/members/mem-1",
        },
      },
    };
    const activeStaff: MerchantMemberItem = {
      ...soleAdmin,
      memberId: "mem-2",
      userId: "usr-2",
      email: "editor@grab.test",
      role: "CATALOG_EDITOR",
      status: "ACTIVE",
      _links: {
        [SellerApiLinks.merchantMember.updateRole]: {
          href: "/api/v1/merchants/mer-1/members/mem-2/role",
        },
        [SellerApiLinks.merchantMember.removeMember]: {
          href: "/api/v1/merchants/mer-1/members/mem-2",
        },
      },
    };
    const invitedStaff: MerchantMemberItem = {
      ...soleAdmin,
      memberId: "mem-3",
      userId: null,
      email: "invited@grab.test",
      role: "CATALOG_EDITOR",
      status: "INVITED",
      joinedAt: null,
      _links: {
        [SellerApiLinks.merchantMember.removeMember]: {
          href: "/api/v1/merchants/mer-1/members/mem-3",
        },
      },
    };
    const removedStaff: MerchantMemberItem = {
      ...soleAdmin,
      memberId: "mem-4",
      userId: "usr-4",
      email: "former@grab.test",
      role: "CATALOG_EDITOR",
      status: "REMOVED",
      _links: {},
    };

    const allMembers = [soleAdmin, activeStaff, invitedStaff, removedStaff];
    const onEditRole = vi.fn();
    const onRemoveMember = vi.fn().mockResolvedValue(undefined);
    const onReinviteMember = vi.fn();

    render(
      <StaffMembersTable
        members={allMembers}
        allMembers={allMembers}
        roles={roles}
        canInvite
        isMutating={false}
        onEditRole={onEditRole}
        onRemoveMember={onRemoveMember}
        onReinviteMember={onReinviteMember}
      />,
    );

    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.getByText("Sole admin")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Actions for owner@grab.test" }),
    ).not.toBeInTheDocument();

    // Active staff: open dropdown -> Change role
    const editorTrigger = screen.getByRole("button", { name: "Actions for editor@grab.test" });
    fireEvent.pointerDown(editorTrigger, { pointerType: "mouse" });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Change role" }));
    expect(onEditRole).toHaveBeenCalledWith(
      { href: "/api/v1/merchants/mer-1/members/mem-2/role" },
      activeStaff,
    );

    // Invited staff: open dropdown -> Cancel invite -> Confirm
    const invitedTrigger = screen.getByRole("button", { name: "Actions for invited@grab.test" });
    fireEvent.pointerDown(invitedTrigger, { pointerType: "mouse" });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Cancel invite" }));
    fireEvent.click(await screen.findByRole("button", { name: "Confirm" }));
    expect(onRemoveMember).toHaveBeenCalledWith(
      { href: "/api/v1/merchants/mer-1/members/mem-3" },
      invitedStaff,
    );

    // Removed staff: open dropdown -> Re-invite
    const removedTrigger = screen.getByRole("button", { name: "Actions for former@grab.test" });
    fireEvent.pointerDown(removedTrigger, { pointerType: "mouse" });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Re-invite" }));
    expect(onReinviteMember).toHaveBeenCalledWith(removedStaff);
  });
});
