import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { SellerApiLinks } from "@khinemyaezin/seller-api";
import type { MerchantInvitationItem } from "@/features/staff/types";
import { PendingInvitationsBanner } from "./pending-invitations-banner";

const mockMutateAsync = vi.fn();
let mockInvitations: MerchantInvitationItem[] = [];

vi.mock("@khinemyaezin/seller-ui", () => ({
  usePlatform: () => ({
    events: { emit: vi.fn() },
  }),
}));

vi.mock("@/features/staff/api/use-staff", () => ({
  useMyPendingInvitations: () => ({
    data: mockInvitations,
    isLoading: false,
  }),
  useAcceptInvitation: () => ({
    mutateAsync: mockMutateAsync,
    isPending: false,
  }),
}));

describe("PendingInvitationsBanner", () => {
  it("renders pending invitations and triggers accept mutation", () => {
    mockInvitations = [
      {
        memberId: "mem-9",
        merchantId: "mer-9",
        merchantDisplayName: "Sunrise Boutique",
        merchantType: "THIRD_PARTY",
        userId: "usr-9",
        role: "CATALOG_EDITOR",
        status: "INVITED",
        invitedBy: "usr-owner",
        invitationExpiresAt: "2026-12-25T00:00:00Z",
        createdAt: "2026-12-15T00:00:00Z",
        _links: {
          [SellerApiLinks.merchantMember.acceptInvitation]: {
            href: "/api/v1/merchants/mer-9/members/mem-9/accept",
          },
        },
      },
    ];

    render(<PendingInvitationsBanner />);

    expect(screen.getByText("Sunrise Boutique")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Accept invitation" }));
    expect(mockMutateAsync).toHaveBeenCalledWith(mockInvitations[0]);
  });
});
