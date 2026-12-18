import { describe, expect, it, vi } from "vitest";
import type { PlatformApiClient } from "@khinemyaezin/seller-contracts";
import { staffService } from "./staff";

function createMockApi() {
  return {
    followLink: vi.fn(),
    request: vi.fn(),
    withConfig: vi.fn(),
  } as unknown as PlatformApiClient & { followLink: ReturnType<typeof vi.fn> };
}

describe("staffService", () => {
  it("delegates member, role, and invitation requests through api.followLink", async () => {
    const api = createMockApi();
    const link = { href: "/api/v1/merchants/mer-1/members" };

    await staffService.listMembers(api, link);
    expect(api.followLink).toHaveBeenCalledWith(link, "GET");

    const invitePayload = { email: "staff@grab.test", role: "CATALOG_EDITOR" };
    await staffService.inviteMember(api, link, invitePayload);
    expect(api.followLink).toHaveBeenCalledWith(link, "POST", invitePayload);

    await staffService.updateMemberRole(api, link, { role: "MERCHANT_ADMIN" });
    expect(api.followLink).toHaveBeenCalledWith(link, "PATCH", { role: "MERCHANT_ADMIN" });

    await staffService.removeMember(api, link);
    expect(api.followLink).toHaveBeenCalledWith(link, "DELETE");

    const rolePayload = {
      code: "CATALOG_EDITOR",
      name: "Catalog Editor",
      authorityCodes: ["PRODUCT_READ"],
    };
    await staffService.createRole(api, link, rolePayload);
    expect(api.followLink).toHaveBeenCalledWith(link, "POST", rolePayload);

    const updateRolePayload = {
      name: "Catalog Manager",
      description: "Manages catalog",
      active: false,
      authorityCodes: ["PRODUCT_READ", "PRODUCT_WRITE"],
    };
    await staffService.updateRole(api, link, updateRolePayload);
    expect(api.followLink).toHaveBeenCalledWith(link, "PUT", updateRolePayload);

    await staffService.removeRole(api, link);
    expect(api.followLink).toHaveBeenCalledWith(link, "DELETE");

    await staffService.acceptInvitation(api, link);
    expect(api.followLink).toHaveBeenCalledWith(link, "POST");

    await staffService.acceptInvitationByToken(api, link, { acceptanceToken: "tok-123" });
    expect(api.followLink).toHaveBeenCalledWith(link, "POST", { acceptanceToken: "tok-123" });
  });

  it("passes name and pagination query params in listRoles when filter is provided", async () => {
    const api = createMockApi();
    const rolesLink = {
      href: "/api/v1/merchants/mer-1/roles{?name,page,size}",
      templated: true,
    };

    await staffService.listRoles(api, rolesLink);
    expect(api.followLink).toHaveBeenNthCalledWith(1, rolesLink, "GET");

    await staffService.listRoles(api, rolesLink, { name: "  catalog  ", page: 1, size: 10 });
    expect(api.followLink).toHaveBeenNthCalledWith(2, rolesLink, "GET", undefined, {
      name: "catalog",
      page: "1",
      size: "10",
    });

    await staffService.listRoles(api, rolesLink, { name: "   ", page: 0, size: 20 });
    expect(api.followLink).toHaveBeenNthCalledWith(3, rolesLink, "GET", undefined, {
      page: "0",
      size: "20",
    });
  });
});
