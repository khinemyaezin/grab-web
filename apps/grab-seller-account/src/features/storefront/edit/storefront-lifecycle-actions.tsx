import { useId, useState, type ReactNode } from "react";
import { Archive, CheckCircle, Ellipsis, Pause, RotateCcw } from "lucide-react";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { Textarea } from "@khinemyaezin/seller-ui/components/textarea";
import { Field, FieldError, FieldLabel } from "@khinemyaezin/seller-ui/components/field";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@khinemyaezin/seller-ui/components/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@khinemyaezin/seller-ui/components/dropdown-menu";
import { resolveLink, SellerApiLinks, type HateoasLink } from "@khinemyaezin/seller-api";
import type { StorefrontLifecycleEvent } from "@/features/storefront/types";
import {
  useActivateStorefrontMutation,
  useCloseStorefrontMutation,
  useReactivateStorefrontMutation,
  useSuspendStorefrontMutation,
} from "@/features/storefront/api/use-storefronts";
import { problemDetailMessage } from "@/features/storefront/lib/problem-detail";

export type StorefrontLifecycleActionsProps = {
  links?: Record<string, HateoasLink>;
  onLifecycleEvent?: (event: StorefrontLifecycleEvent) => void;
  leadingItems?: ReactNode;
  triggerVariant?: "secondary" | "ghost";
};

type ConfirmKind = "activate" | "reactivate";
type ReasonKind = "suspend" | "close";

export function StorefrontLifecycleActions({
  links,
  onLifecycleEvent,
  leadingItems,
  triggerVariant = "secondary",
}: StorefrontLifecycleActionsProps) {
  const reasonFieldId = useId();
  const activateLink = resolveLink(links, SellerApiLinks.storefront.activateStorefront);
  const suspendLink = resolveLink(links, SellerApiLinks.storefront.suspendStorefront);
  const reactivateLink = resolveLink(links, SellerApiLinks.storefront.reactivateStorefront);
  const closeLink = resolveLink(links, SellerApiLinks.storefront.closeStorefront);

  const activateMutation = useActivateStorefrontMutation();
  const reactivateMutation = useReactivateStorefrontMutation();
  const suspendMutation = useSuspendStorefrontMutation();
  const closeMutation = useCloseStorefrontMutation();

  const [confirmKind, setConfirmKind] = useState<ConfirmKind | null>(null);
  const [reasonKind, setReasonKind] = useState<ReasonKind | null>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | undefined>();

  const pending =
    activateMutation.isPending ||
    reactivateMutation.isPending ||
    suspendMutation.isPending ||
    closeMutation.isPending;

  const run = async (
    action: () => Promise<unknown>,
    success: StorefrontLifecycleEvent["type"],
    failure: StorefrontLifecycleEvent["type"],
    fallback: string,
  ) => {
    try {
      await action();
      onLifecycleEvent?.({ type: success } as StorefrontLifecycleEvent);
    } catch (error) {
      onLifecycleEvent?.({
        type: failure,
        message: problemDetailMessage(error, fallback),
      } as StorefrontLifecycleEvent);
    }
  };

  const handleConfirm = () => {
    if (pending) return;
    if (confirmKind === "activate" && activateLink) {
      setConfirmKind(null);
      void run(
        () => activateMutation.mutateAsync({ link: activateLink }),
        "activated",
        "activateFailed",
        "Failed to activate storefront",
      );
    }
    if (confirmKind === "reactivate" && reactivateLink) {
      setConfirmKind(null);
      void run(
        () => reactivateMutation.mutateAsync({ link: reactivateLink }),
        "reactivated",
        "reactivateFailed",
        "Failed to reactivate storefront",
      );
    }
  };

  const handleReasonConfirm = () => {
    if (pending) return;
    const trimmed = reason.trim();
    if (!trimmed) {
      setReasonError("Reason is required");
      return;
    }
    if (trimmed.length > 1000) {
      setReasonError("Reason must not exceed 1000 characters");
      return;
    }
    if (reasonKind === "suspend" && suspendLink) {
      setReasonKind(null);
      setReason("");
      void run(
        () => suspendMutation.mutateAsync({ link: suspendLink, request: { reason: trimmed } }),
        "suspended",
        "suspendFailed",
        "Failed to suspend storefront",
      );
    }
    if (reasonKind === "close" && closeLink) {
      setReasonKind(null);
      setReason("");
      void run(
        () => closeMutation.mutateAsync({ link: closeLink, request: { reason: trimmed } }),
        "closed",
        "closeFailed",
        "Failed to close storefront",
      );
    }
  };

  const hasPrimaryActions = Boolean(activateLink || reactivateLink || suspendLink);
  const hasLifecycleActions = Boolean(hasPrimaryActions || closeLink);
  const hasActions = Boolean(leadingItems || hasLifecycleActions);
  if (!hasActions) {
    return null;
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant={triggerVariant}
            size="sm"
            aria-label="Storefront actions"
            disabled={pending}
          >
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuGroup>
            {leadingItems}
            {leadingItems && hasLifecycleActions ? <DropdownMenuSeparator /> : null}
            {activateLink ? (
              <DropdownMenuItem disabled={pending} onClick={() => setConfirmKind("activate")}>
                <CheckCircle />
                Activate
              </DropdownMenuItem>
            ) : null}
            {reactivateLink ? (
              <DropdownMenuItem disabled={pending} onClick={() => setConfirmKind("reactivate")}>
                <RotateCcw />
                Reactivate
              </DropdownMenuItem>
            ) : null}
            {suspendLink ? (
              <DropdownMenuItem
                disabled={pending}
                onClick={() => {
                  setReason("");
                  setReasonError(undefined);
                  setReasonKind("suspend");
                }}
              >
                <Pause />
                Suspend
              </DropdownMenuItem>
            ) : null}
            {hasPrimaryActions && closeLink ? <DropdownMenuSeparator /> : null}
            {closeLink ? (
              <DropdownMenuItem
                variant="destructive"
                disabled={pending}
                onClick={() => {
                  setReason("");
                  setReasonError(undefined);
                  setReasonKind("close");
                }}
              >
                <Archive />
                Close
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog
        open={confirmKind !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmKind(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirmKind === "activate" ? "Activate storefront?" : "Reactivate storefront?"}
            </DialogTitle>
            <DialogDescription>
              {confirmKind === "activate"
                ? "This storefront will open to the public. Your seller account must be Active."
                : "This storefront will return online to shoppers. Your seller account must be Active."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={pending} onClick={() => setConfirmKind(null)}>
              Cancel
            </Button>
            <Button disabled={pending} onClick={handleConfirm}>
              {confirmKind === "activate" ? "Activate" : "Reactivate"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={reasonKind !== null}
        onOpenChange={(open) => {
          if (!open) setReasonKind(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {reasonKind === "suspend" ? "Suspend storefront?" : "Close storefront permanently?"}
            </DialogTitle>
            <DialogDescription>
              {reasonKind === "suspend"
                ? "Shoppers will see Store Unavailable and cannot place new orders. Existing orders, catalog records, and sales history remain preserved."
                : "Warning: closing a storefront is permanent and irreversible. It becomes read-only and cannot be reactivated or edited."}
            </DialogDescription>
          </DialogHeader>
          <Field data-invalid={!!reasonError}>
            <FieldLabel htmlFor={reasonFieldId}>Reason</FieldLabel>
            <Textarea
              id={reasonFieldId}
              aria-invalid={!!reasonError}
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setReasonError(undefined);
              }}
              maxLength={1000}
            />
            <FieldError errors={reasonError ? [{ message: reasonError }] : []} />
          </Field>
          <DialogFooter>
            <Button variant="outline" disabled={pending} onClick={() => setReasonKind(null)}>
              Cancel
            </Button>
            <Button
              variant={reasonKind === "close" ? "destructive" : "default"}
              disabled={pending}
              onClick={handleReasonConfirm}
            >
              {reasonKind === "suspend" ? "Suspend" : "Close storefront"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
