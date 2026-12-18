import { describe, expect, it } from "vitest";
import {
  PendingSellerApiLinks,
  SellerApiLinks,
  SellerAuthApiLinks,
  SellerDiscoveryApiLinks,
  SellerMerchantApiLinks,
  SellerSessionApiLinks,
} from "./api-links.js";

function relationValues(): string[] {
  return [
    ...Object.values(SellerApiLinks.discovery),
    ...Object.values(SellerApiLinks.auth),
    ...Object.values(SellerApiLinks.session),
    ...Object.values(SellerApiLinks.merchant),
    ...Object.values(SellerApiLinks.merchantApplication),
    ...Object.values(SellerApiLinks.merchantMember),
    ...Object.values(SellerApiLinks.merchantRole),
    ...Object.values(SellerApiLinks.facility),
    ...Object.values(SellerApiLinks.inventory),
    ...Object.values(SellerApiLinks.reorderSuggestion),
    ...Object.values(SellerApiLinks.category),
    ...Object.values(SellerApiLinks.product),
    ...Object.values(SellerApiLinks.variantOption),
    ...Object.values(SellerApiLinks.pricing),
    ...Object.values(SellerApiLinks.salesChannel),
    ...Object.values(SellerApiLinks.publishableKey),
    ...Object.values(SellerApiLinks.region),
    ...Object.values(SellerApiLinks.storefront),
    ...Object.values(SellerApiLinks.workflow),
    ...Object.values(SellerApiLinks.allocation),
  ];
}

describe("SellerApiLinks", () => {
  it("defines canonical renamed relations", () => {
    expect(SellerApiLinks.auth.csrf).toBe("get-csrf-token");
    expect(SellerApiLinks.auth.login).toBe("login");
    expect(SellerApiLinks.facility.getLocation).toBe("get-location");
    expect(SellerApiLinks.inventory.getInventoryItem).toBe("get-inventory-item");
    expect(SellerApiLinks.reorderSuggestion.listSuggestions).toBe("list-reorder-suggestions");
    expect(SellerApiLinks.merchant.updateMerchant).toBe("update-merchant");
    expect(SellerApiLinks.session.acceptAccessInvitationByToken).toBe(
      "accept-access-invitation-by-token",
    );
    expect(SellerApiLinks.session.acceptAccessInvitation).toBe("accept-access-invitation");
    expect(SellerApiLinks.session.getSession).toBe("get-session");
    expect(SellerApiLinks.session.listAccessAssignments).toBe("list-access-assignments");
    expect(SellerApiLinks.session.listAccessInvitations).toBe("list-access-invitations");
    expect(SellerApiLinks.session.selectContext).toBe("select-context");
    expect(SellerApiLinks.session.switchContext).toBe("switch-context");
    expect(SellerApiLinks.merchant.getMerchant).toBe("get-merchant");
    expect(SellerApiLinks.merchantApplication.getMerchantOnboarding).toBe(
      "get-merchant-onboarding",
    );
    expect(SellerApiLinks.merchantApplication.getApplication).toBe("get-application");
    expect(SellerApiLinks.merchantApplication.submitApplication).toBe("submit-application");
    expect(SellerApiLinks.merchantApplication.getB2cApplication).toBe("get-b2c-application");
    expect(SellerApiLinks.merchantApplication.createB2cApplication).toBe("create-b2c-application");
    expect(SellerApiLinks.merchantMember.getMember).toBe("get-merchant-member");
    expect(SellerApiLinks.merchantMember.createMerchantAccessInvitation).toBe(
      "create-merchant-access-invitation",
    );
    expect(SellerApiLinks.merchantRole.updateRole).toBe("update-merchant-role");
    expect(SellerApiLinks.merchantRole.removeRole).toBe("remove-merchant-role");
  });

  it("defines discovery root relations and the standard self relation", () => {
    expect(SellerDiscoveryApiLinks.self).toBe("self");
    expect(SellerDiscoveryApiLinks.eventStream).toBe("event-stream");
    expect(SellerDiscoveryApiLinks.authRoot).toBe("get-auth-root");
    expect(SellerDiscoveryApiLinks.merchantRoot).toBe("get-merchant-root");
  });

  it("keeps canonical relation values unique", () => {
    const values = relationValues();
    expect(new Set(values).size).toBe(values.length);
  });

  it("keeps pending web-only relations separate from canonical relations", () => {
    const canonical = new Set(relationValues());
    const pending = Object.values(PendingSellerApiLinks);

    expect(canonical).toContain("event-stream");
    expect(canonical).toContain("create-staged-media-upload");
    expect(canonical).toContain("generate-variation-matrix");
    expect(canonical).toContain("search-locations");
    expect(pending).toContain("list-variant-price-links");
    expect(pending.some((rel) => canonical.has(rel))).toBe(false);
    expect(SellerAuthApiLinks.csrf).not.toBe("csrf-token");
    expect(SellerMerchantApiLinks.getMerchant).not.toBe("get-current-merchant");
    expect(SellerSessionApiLinks.selectContext).not.toBe("select-access-context");
  });
});
