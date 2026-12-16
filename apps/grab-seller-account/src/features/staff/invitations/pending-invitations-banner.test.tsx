import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { SellerApiLinks, type HateoasLink } from "@khinemyaezin/seller-api";
import type { MerchantInvitationItem } from "@/features/staff/types";
import { PendingInvitationsBanner } from "./pending-invitations-banner";

const mockMutateAsync = vi.fn();
const mockTokenMutateAsync = vi.fn();
const mockRefresh = vi.fn();
const mockEmit = vi.fn();
let mockInvitations: MerchantInvitationItem[] = [];
let mockTokenAcceptLink: HateoasLink | undefined = undefined;

vi.mock("@khinemyaezin/seller-ui", () => ({
  usePlatform: () => ({
    events: { emit: mockEmit },
    session: { refresh: mockRefresh },
  }),
}));

vi.mock("@/features/merchant/api/use-root", () => ({
  useMerchantLink: (rel: string) =>
    rel === "listMyInvitations" ? { href: "/api/v1/merchants/invitations/me" } : undefined,
}));

vi.mock("@/features/staff/api", () => ({
  useMyPendingInvitations: () => ({
    data: mockInvitations,
    isLoading: false,
  }),
  useAcceptInvitationByTokenLink: () => ({
    data: mockTokenAcceptLink,
  }),
  useAcceptInvitation: () => ({
    mutateAsync: mockMutateAsync,
    isPending: false,
  }),
  useAcceptInvitationByToken: () => ({
    mutateAsync: mockTokenMutateAsync,
    isPending: false,
  }),
}));

describe("PendingInvitationsBanner", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockInvitations = [];
    mockTokenAcceptLink = undefined;
    window.history.replaceState({}, "", "/");
  });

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

  it("accepts token-based invitation from URL query param when HATEOAS link is present", async () => {
    window.history.replaceState({}, "", "/?invitationToken=tok-xyz");
    mockTokenAcceptLink = { href: "/api/v1/merchants/invitations/accept" };
    mockTokenMutateAsync.mockResolvedValueOnce({ memberId: "mem-10", status: "ACTIVE" });
    mockRefresh.mockResolvedValueOnce(undefined);

    render(<PendingInvitationsBanner />);

    fireEvent.click(screen.getByRole("button", { name: "Accept invitation link" }));

    await waitFor(() => {
      expect(mockTokenMutateAsync).toHaveBeenCalledWith({
        link: { href: "/api/v1/merchants/invitations/accept" },
        payload: { acceptanceToken: "tok-xyz" },
      });
      expect(mockRefresh).toHaveBeenCalledTimes(1);
      expect(mockEmit).toHaveBeenCalledWith(
        "shell:toast:v1",
        expect.objectContaining({ type: "success" }),
      );
    });
  });
});
