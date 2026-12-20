import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { SellerApiLinks, type HateoasLink } from "@khinemyaezin/seller-api";
import type { MerchantInvitationItem } from "@/features/staff/types";
import { PendingInvitationsBanner } from "./pending-invitations-banner";

const mockMutateAsync = vi.fn();
const mockTokenMutateAsync = vi.fn();
const mockRefresh = vi.fn();
let mockInvitations: MerchantInvitationItem[] = [];
let mockTokenAcceptLink: HateoasLink | undefined = undefined;

vi.mock("@khinemyaezin/seller-ui", () => ({
  usePlatform: () => ({
    session: { refresh: mockRefresh },
  }),
}));

vi.mock("@/features/staff/api", () => ({
  useSessionAccessInvitationsLink: () => ({
    data: { href: "/api/v1/identity/session/access-invitations" },
  }),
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
  });

  it("renders pending invitations, passes resolved accept link, and emits invitationAccepted", async () => {
    mockMutateAsync.mockResolvedValueOnce(undefined);
    mockRefresh.mockResolvedValueOnce(undefined);
    const onLifecycleEvent = vi.fn();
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
          [SellerApiLinks.session.acceptAccessInvitation]: {
            href: "/api/v1/identity/session/access-invitations/mem-9/acceptance",
          },
        },
      },
    ];

    render(
      <MemoryRouter>
        <PendingInvitationsBanner onLifecycleEvent={onLifecycleEvent} />
      </MemoryRouter>,
    );

    expect(screen.getByText("Sunrise Boutique")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Accept invitation" }));

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({
        link: { href: "/api/v1/identity/session/access-invitations/mem-9/acceptance" },
      });
      expect(mockRefresh).toHaveBeenCalledTimes(1);
      expect(onLifecycleEvent).toHaveBeenCalledWith({
        type: "invitationAccepted",
        merchantDisplayName: "Sunrise Boutique",
      });
    });
  });

  it("accepts token-based invitation from router search params when HATEOAS link is present", async () => {
    mockTokenAcceptLink = { href: "/api/v1/identity/session/access-invitations/acceptance" };
    mockTokenMutateAsync.mockResolvedValueOnce({ memberId: "mem-10", status: "ACTIVE" });
    mockRefresh.mockResolvedValueOnce(undefined);
    const onLifecycleEvent = vi.fn();

    render(
      <MemoryRouter initialEntries={["/?invitationToken=tok-xyz"]}>
        <PendingInvitationsBanner onLifecycleEvent={onLifecycleEvent} />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Accept invitation link" }));

    await waitFor(() => {
      expect(mockTokenMutateAsync).toHaveBeenCalledWith({
        link: { href: "/api/v1/identity/session/access-invitations/acceptance" },
        request: { acceptanceToken: "tok-xyz" },
      });
      expect(mockRefresh).toHaveBeenCalledTimes(1);
      expect(onLifecycleEvent).toHaveBeenCalledWith({
        type: "invitationAccepted",
      });
    });
  });
});
