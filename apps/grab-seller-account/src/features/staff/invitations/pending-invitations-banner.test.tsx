import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { SellerApiLinks } from "@khinemyaezin/seller-api";
import type { MerchantInvitationItem } from "@/features/staff/types";
import { PendingInvitationsBanner } from "./pending-invitations-banner";

const mockMutateAsync = vi.fn();
const mockRefresh = vi.fn();
const mockEmit = vi.fn();
let mockInvitations: MerchantInvitationItem[] = [];

vi.mock("@khinemyaezin/seller-ui", () => ({
  usePlatform: () => ({
    events: { emit: mockEmit },
    session: { refresh: mockRefresh },
  }),
}));

vi.mock("@/features/merchant/api/use-root", () => ({
  useMerchantLink: (rel: string) =>
    rel === "listMyInvitations" ? { href: "/api/v1/merchants/invitations" } : undefined,
}));

vi.mock("@/features/staff/api", () => ({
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
  it("renders pending invitations, triggers accept mutation, and refreshes session", async () => {
    mockMutateAsync.mockResolvedValueOnce(undefined);
    mockRefresh.mockResolvedValueOnce(undefined);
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

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith(mockInvitations[0]);
      expect(mockRefresh).toHaveBeenCalledTimes(1);
      expect(mockEmit).toHaveBeenCalledWith(
        "shell:toast:v1",
        expect.objectContaining({ type: "success" }),
      );
    });
  });
});
