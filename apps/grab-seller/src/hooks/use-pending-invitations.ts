import { useContext } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchMerchantRoot } from "@khinemyaezin/seller-api";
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
  const merchantEntry = entryLinks?.merchant ?? null;

  return useQuery<PendingInvitationSummary[]>({
    queryKey: ["shell-my-invitations", user?.id ?? null, merchantEntry?.href ?? null],
    queryFn: async () => {
      if (!merchantEntry) {
        return [];
      }
      const root = await fetchMerchantRoot(platform.api, merchantEntry);
      if (!root.listMyInvitations) {
        return [];
      }
      const response = await platform.api.followLink<InvitationsCollectionResponse>(
        root.listMyInvitations,
        "GET",
      );
      return (
        response?._embedded?.merchantInvitationResponseList ??
        response?._embedded?.merchantInvitationResponses ??
        []
      );
    },
    enabled: isAuthenticated && !!merchantEntry,
    staleTime: 60_000,
  });
}
