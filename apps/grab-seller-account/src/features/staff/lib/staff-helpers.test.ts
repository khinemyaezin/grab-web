import { describe, expect, it } from "vitest";
import {
  buildRoleCode,
  filterMembers,
  getAssignableRoles,
  groupAuthoritiesByModule,
  isSoleActiveAdmin,
  MERCHANT_ADMIN_ROLE,
} from "./staff-helpers";
import type { MerchantMemberItem } from "@/features/staff/types";

const baseMember: MerchantMemberItem = {
  memberId: "mem-1",
  merchantId: "mer-1",
  userId: "usr-1",
  email: "owner@grab.test",
  role: MERCHANT_ADMIN_ROLE,
  status: "ACTIVE",
  invitedBy: "usr-1",
  invitationExpiresAt: null,
  joinedAt: "2026-12-01T00:00:00Z",
  createdAt: "2026-12-01T00:00:00Z",
  updatedAt: "2026-12-01T00:00:00Z",
  version: 0,
};

describe("staff-helpers", () => {
  it("normalizes role display names into uppercase role codes", () => {
    expect(buildRoleCode("Catalog Manager")).toBe("CATALOG_MANAGER");
    expect(buildRoleCode("  99ops lead ")).toBe("ROLE_99OPS_LEAD");
    expect(buildRoleCode("   ")).toBe("");
  });

  it("identifies sole active merchant admins accurately", () => {
    const invitedAdmin: MerchantMemberItem = {
      ...baseMember,
      memberId: "mem-2",
      userId: "usr-2",
      email: "invited@grab.test",
      status: "INVITED",
    };
    const staffMember: MerchantMemberItem = {
      ...baseMember,
      memberId: "mem-3",
      userId: "usr-3",
      email: "staff@grab.test",
      role: "CATALOG_EDITOR",
    };

    const singleAdminRoster = [baseMember, invitedAdmin, staffMember];
    expect(isSoleActiveAdmin(baseMember, singleAdminRoster)).toBe(true);
    expect(isSoleActiveAdmin(invitedAdmin, singleAdminRoster)).toBe(false);
    expect(isSoleActiveAdmin(staffMember, singleAdminRoster)).toBe(false);

    const twoAdminsRoster = [
      baseMember,
      { ...baseMember, memberId: "mem-4", userId: "usr-4", status: "ACTIVE" as const },
    ];
    expect(isSoleActiveAdmin(baseMember, twoAdminsRoster)).toBe(false);
  });

  it("filters members by status tab and search query", () => {
    const invited: MerchantMemberItem = {
      ...baseMember,
      memberId: "mem-2",
      userId: "usr-2",
      email: "alice@store.test",
      role: "STAFF",
      status: "INVITED",
    };
    const unregisteredInvited: MerchantMemberItem = {
      ...baseMember,
      memberId: "inv-3",
      userId: null,
      email: "newcomer@store.test",
      role: "STAFF",
      status: "INVITED",
    };
    expect(filterMembers([baseMember, invited, unregisteredInvited], "INVITED", "")).toHaveLength(
      2,
    );
    expect(filterMembers([baseMember, invited, unregisteredInvited], "ALL", "alice")).toHaveLength(
      1,
    );
    expect(
      filterMembers([baseMember, invited, unregisteredInvited], "ALL", "newcomer"),
    ).toHaveLength(1);
    expect(filterMembers([baseMember, invited], "ACTIVE", "alice")).toHaveLength(0);
  });

  it("ensures MERCHANT_ADMIN is included in assignable roles and groups authorities by module", () => {
    const roles = getAssignableRoles([
      {
        code: "CATALOG_EDITOR",
        name: "Catalog Editor",
        description: null,
        kind: "CUSTOM",
        active: true,
        assignable: true,
        authorities: ["PRODUCT_WRITE"],
      },
    ]);
    expect(roles.map((r) => r.code)).toEqual([MERCHANT_ADMIN_ROLE, "CATALOG_EDITOR"]);

    const grouped = groupAuthoritiesByModule([
      { code: "PRODUCT_WRITE", moduleKey: "catalog", name: "Edit Products", description: null },
      { code: "ORDER_READ", moduleKey: "order", name: "View Orders", description: null },
    ]);
    expect(grouped.map((g) => g.moduleKey)).toEqual(["catalog", "order"]);
  });
});
