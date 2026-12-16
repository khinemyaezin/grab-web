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

    await staffService.grantRoleAuthority(api, link);
    expect(api.followLink).toHaveBeenCalledWith(link, "POST");

    await staffService.revokeRoleAuthority(api, link);
    expect(api.followLink).toHaveBeenCalledWith(link, "DELETE");

    await staffService.acceptInvitation(api, link);
    expect(api.followLink).toHaveBeenCalledWith(link, "POST");

    await staffService.acceptInvitationByToken(api, link, { acceptanceToken: "tok-123" });
    expect(api.followLink).toHaveBeenCalledWith(link, "POST", { acceptanceToken: "tok-123" });
  });
});
