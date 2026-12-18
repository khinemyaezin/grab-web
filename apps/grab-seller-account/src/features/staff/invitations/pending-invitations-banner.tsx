import { useState } from "react";
import { useSearchParams } from "react-router";
import {
  isApiError,
  resolveLink,
  SellerApiLinks,
  type HateoasLink,
} from "@khinemyaezin/seller-api";
import { usePlatform } from "@khinemyaezin/seller-ui";
import { Badge } from "@khinemyaezin/seller-ui/components/badge";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@khinemyaezin/seller-ui/components/card";
import {
  useAcceptInvitation,
  useAcceptInvitationByToken,
  useAcceptInvitationByTokenLink,
  useMyPendingInvitations,
  useSessionAccessInvitationsLink,
} from "@/features/staff/api";
import type { InvitationsLifecycleEvent, MerchantInvitationItem } from "@/features/staff/types";

export type PendingInvitationsBannerProps = {
  onLifecycleEvent?: (event: InvitationsLifecycleEvent) => void;
};

export function PendingInvitationsBanner({ onLifecycleEvent }: PendingInvitationsBannerProps) {
  const platform = usePlatform();
  const [searchParams] = useSearchParams();
  const listMyInvitationsLink = useSessionAccessInvitationsLink().data;
  const invitationsQuery = useMyPendingInvitations(listMyInvitationsLink);
  const acceptByTokenLinkQuery = useAcceptInvitationByTokenLink(listMyInvitationsLink);
  const acceptMutation = useAcceptInvitation();
  const acceptByTokenMutation = useAcceptInvitationByToken();
  const [tokenAccepted, setTokenAccepted] = useState(false);

  const urlToken = (searchParams.get("invitationToken") ?? searchParams.get("token") ?? "").trim();
  const invitations = invitationsQuery.data ?? [];
  const acceptByTokenLink = acceptByTokenLinkQuery.data;
  const showTokenCard = Boolean(urlToken) && !tokenAccepted && Boolean(acceptByTokenLink);

  if (invitationsQuery.isLoading || (invitations.length === 0 && !showTokenCard)) {
    return null;
  }

  const handleAccept = async (acceptLink: HateoasLink, invitation: MerchantInvitationItem) => {
    try {
      await acceptMutation.mutateAsync({ link: acceptLink });
      await platform?.session.refresh();
      onLifecycleEvent?.({
        type: "invitationAccepted",
        merchantDisplayName: invitation.merchantDisplayName,
      });
    } catch (error) {
      onLifecycleEvent?.({
        type: "invitationAcceptFailed",
        message: isApiError(error) ? error.detail || error.message : undefined,
      });
    }
  };

  const handleAcceptByToken = async () => {
    if (!acceptByTokenLink || !urlToken) {
      return;
    }
    try {
      await acceptByTokenMutation.mutateAsync({
        link: acceptByTokenLink,
        request: { acceptanceToken: urlToken },
      });
      setTokenAccepted(true);
      await platform?.session.refresh();
      onLifecycleEvent?.({ type: "invitationAccepted" });
    } catch (error) {
      onLifecycleEvent?.({
        type: "invitationAcceptFailed",
        message: isApiError(error) ? error.detail || error.message : undefined,
      });
    }
  };

  const isMutating = acceptMutation.isPending || acceptByTokenMutation.isPending;

  return (
    <div className="mb-6 space-y-4">
      {showTokenCard && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Accept team invitation</CardTitle>
            <CardDescription>
              Accept your email invitation link to join this merchant store.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground truncate text-xs">
              Invitation token detected
            </span>
            <Button size="sm" disabled={isMutating} onClick={() => void handleAcceptByToken()}>
              {acceptByTokenMutation.isPending ? "Joining..." : "Accept invitation link"}
            </Button>
          </CardContent>
        </Card>
      )}

      {invitations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pending team invitations</CardTitle>
            <CardDescription>
              Accept an invitation below to access an existing 3P business merchant store.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {invitations.map((invitation) => {
              const acceptLink = resolveLink(
                invitation._links,
                SellerApiLinks.session.acceptAccessInvitation,
              );
              return (
                <div
                  key={invitation.memberId}
                  className="flex flex-col justify-between gap-3 rounded-md border p-3 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 font-medium">
                      <span>{invitation.merchantDisplayName}</span>
                      <Badge variant="outline">{invitation.role}</Badge>
                    </div>
                    {invitation.invitationExpiresAt && (
                      <p className="text-muted-foreground text-xs">
                        Expires {new Date(invitation.invitationExpiresAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  {acceptLink && (
                    <Button
                      size="sm"
                      disabled={isMutating}
                      onClick={() => void handleAccept(acceptLink, invitation)}
                    >
                      {acceptMutation.isPending ? "Joining..." : "Accept invitation"}
                    </Button>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
