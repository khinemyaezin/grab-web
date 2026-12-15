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
  it("protects sole admin, shows Cancel invite for invited rows, and Re-invite for removed rows", () => {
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
    const invitedStaff: MerchantMemberItem = {
      ...soleAdmin,
      memberId: "mem-2",
      userId: "usr-2",
      email: "invited@grab.test",
      role: "CATALOG_EDITOR",
      status: "INVITED",
      joinedAt: null,
      _links: {
        [SellerApiLinks.merchantMember.removeMember]: {
          href: "/api/v1/merchants/mer-1/members/mem-2",
        },
      },
    };
    const removedStaff: MerchantMemberItem = {
      ...soleAdmin,
      memberId: "mem-3",
      userId: "usr-3",
      email: "former@grab.test",
      role: "CATALOG_EDITOR",
      status: "REMOVED",
      _links: {},
    };

    const allMembers = [soleAdmin, invitedStaff, removedStaff];
    const onReinviteMember = vi.fn();

    render(
      <StaffMembersTable
        members={allMembers}
        allMembers={allMembers}
        roles={roles}
        canInvite
        isMutating={false}
        onChangeRole={vi.fn()}
        onRemoveMember={vi.fn()}
        onReinviteMember={onReinviteMember}
      />,
    );

    expect(screen.getByText("Sole admin")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel invite" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Re-invite" }));
    expect(onReinviteMember).toHaveBeenCalledWith(removedStaff);
  });
});
