import { useContext } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchSessionLinks } from "@khinemyaezin/seller-api";
import { useAuth } from "../app/AuthContext";
import { EntryLinkContext } from "../app/EntryLinkContext";

export type PendingInvitationSummary = {
  memberId: string;
  merchantId: string;
  merchantDisplayName: string;
  role: string;
};

type InvitationsCollectionResponse = {
  _embedded?: {
    merchantInvitationResponseList?: PendingInvitationSummary[];
    merchantInvitationResponses?: PendingInvitationSummary[];
  };
};

export function usePendingInvitations() {
  const { isAuthenticated, user, platform } = useAuth();
  const entryLinks = useContext(EntryLinkContext);
  const identityEntry = entryLinks?.identity ?? null;

  return useQuery<PendingInvitationSummary[]>({
    queryKey: ["shell-my-invitations", user?.id ?? null, identityEntry?.href ?? null],
    queryFn: async () => {
      if (!identityEntry) {
        return [];
      }
      const sessionLinks = await fetchSessionLinks(platform.api, identityEntry);
      if (!sessionLinks.listAccessInvitations) {
        return [];
      }
      const response = await platform.api.followLink<InvitationsCollectionResponse>(
        sessionLinks.listAccessInvitations,
        "GET",
      );
      return (
        response?._embedded?.merchantInvitationResponseList ??
        response?._embedded?.merchantInvitationResponses ??
        []
      );
    },
    enabled: isAuthenticated && !!identityEntry,
    staleTime: 60_000,
  });
}
