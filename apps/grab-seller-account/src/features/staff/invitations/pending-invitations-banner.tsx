import { useState } from "react";
import { hasLink, isApiError, SellerApiLinks } from "@khinemyaezin/seller-api";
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
import { useMerchantLink } from "@/features/merchant/api/use-root";
import {
  useAcceptInvitation,
  useAcceptInvitationByToken,
  useAcceptInvitationByTokenLink,
  useMyPendingInvitations,
} from "@/features/staff/api";
import type { MerchantInvitationItem } from "@/features/staff/types";

function readTokenFromLocation(): string {
  if (typeof window === "undefined") {
    return "";
  }
  const params = new URLSearchParams(window.location.search);
  return (params.get("invitationToken") ?? params.get("token") ?? "").trim();
}

export function PendingInvitationsBanner() {
  const platform = usePlatform();
  const listMyInvitationsLink = useMerchantLink("listMyInvitations");
  const invitationsQuery = useMyPendingInvitations(listMyInvitationsLink);
  const acceptByTokenLinkQuery = useAcceptInvitationByTokenLink(listMyInvitationsLink);
  const acceptMutation = useAcceptInvitation();
  const acceptByTokenMutation = useAcceptInvitationByToken();
  const [tokenAccepted, setTokenAccepted] = useState(false);

  const urlToken = readTokenFromLocation();
  const invitations = invitationsQuery.data ?? [];
  const acceptByTokenLink = acceptByTokenLinkQuery.data;
  const showTokenCard = Boolean(urlToken) && !tokenAccepted && Boolean(acceptByTokenLink);

  if (invitationsQuery.isLoading || (invitations.length === 0 && !showTokenCard)) {
    return null;
  }

  const toast = (type: "success" | "error", message: string) =>
    platform?.events.emit("shell:toast:v1", { type, message, position: "top-center" });

  const handleAccept = async (invitation: MerchantInvitationItem) => {
    try {
      await acceptMutation.mutateAsync(invitation);
      await platform?.session.refresh();
      toast(
        "success",
        `Joined ${invitation.merchantDisplayName}. Select your store context to continue.`,
      );
    } catch (error) {
      toast(
        "error",
        isApiError(error) ? error.detail || error.message : "Failed to accept invitation",
      );
    }
  };

  const handleAcceptByToken = async () => {
    if (!acceptByTokenLink || !urlToken) {
      return;
    }
    try {
      await acceptByTokenMutation.mutateAsync({
        link: acceptByTokenLink,
        payload: { acceptanceToken: urlToken },
      });
      setTokenAccepted(true);
      await platform?.session.refresh();
      toast("success", "Invitation accepted. Select your store context to continue.");
    } catch (error) {
      toast(
        "error",
        isApiError(error) ? error.detail || error.message : "Failed to accept invitation",
      );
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
              const canAccept = hasLink(
                invitation._links,
                SellerApiLinks.merchantMember.acceptInvitation,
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
                  {canAccept && (
                    <Button
                      size="sm"
                      disabled={isMutating}
                      onClick={() => void handleAccept(invitation)}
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
