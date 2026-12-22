import { useState } from "react";
import { HateoasLink, resolveLink, SellerApiLinks } from "@khinemyaezin/seller-api";
import {
  useProductDeleteMutation,
  useProductPublishMutation,
  useProductRestoreMutation,
  useProductSuspendMutation,
} from "@/features/products/api/use-products";
import { ProductLifecycleEvent } from "@/features/products/types";
import { Archive, CircleCheck, CirclePause, Ellipsis, RotateCcw } from "lucide-react";
import { Button } from "@khinemyaezin/seller-ui/components/index";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@khinemyaezin/seller-ui/components/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@khinemyaezin/seller-ui/components/dropdown-menu";
import { formatError } from "@/features/products/lib/error-formatter";

export type ProductActionsMenuProps = {
  productId?: string;
  links?: Record<string, HateoasLink>;
  onLifecycleEvent?: (event: ProductLifecycleEvent) => void;
};

type ConfirmationAction = "suspend" | "archive" | null;

export default function ProductActionsMenu({
  productId,
  links,
  onLifecycleEvent,
}: ProductActionsMenuProps) {
  const productDeleteLink = resolveLink(links, SellerApiLinks.product.deleteProduct);
  const productRestoreLink = resolveLink(links, SellerApiLinks.pending.restoreProduct);
  const publishProductLink = resolveLink(links, SellerApiLinks.pending.publishProduct);
  const suspendProductLink = resolveLink(links, SellerApiLinks.pending.suspendProduct);

  const deleteProductMutation = useProductDeleteMutation();
  const restoreProductMutation = useProductRestoreMutation();
  const publishProductMutation = useProductPublishMutation();
  const suspendProductMutation = useProductSuspendMutation();

  const [pendingConfirmation, setPendingConfirmation] = useState<ConfirmationAction>(null);

  const hasStatusActions = Boolean(publishProductLink || suspendProductLink);
  const hasArchiveActions = Boolean(productRestoreLink || productDeleteLink);

  if (!hasStatusActions && !hasArchiveActions) {
    return null;
  }

  function handleArchive() {
    if (!productDeleteLink) return;
    setPendingConfirmation(null);
    deleteProductMutation.mutate(
      { link: productDeleteLink, productId },
      {
        onSuccess: () => {
          onLifecycleEvent?.({ type: "archived" });
          deleteProductMutation.reset();
        },
        onError: (err) => {
          onLifecycleEvent?.({
            type: "archiveFailed",
            message: formatError(err, "Failed to archive product"),
          });
          deleteProductMutation.reset();
        },
      },
    );
  }

  function handleOnRestore(targetStatus: "DRAFT" | "ACTIVE") {
    if (!productRestoreLink) return;
    restoreProductMutation.mutate(
      { link: productRestoreLink, targetStatus },
      {
        onSuccess: () => {
          onLifecycleEvent?.({ type: "restored" });
          restoreProductMutation.reset();
        },
        onError: (err) => {
          onLifecycleEvent?.({
            type: "restoreFailed",
            message: formatError(err, "Failed to restore product"),
          });
          restoreProductMutation.reset();
        },
      },
    );
  }

  function handleOnPublish() {
    if (!publishProductLink) return;
    publishProductMutation.mutate(
      { link: publishProductLink },
      {
        onSuccess: () => {
          onLifecycleEvent?.({ type: "published" });
          publishProductMutation.reset();
        },
        onError: (err) => {
          onLifecycleEvent?.({
            type: "publishFailed",
            message: formatError(err, "Failed to publish product"),
          });
          publishProductMutation.reset();
        },
      },
    );
  }

  function handleOnSuspend() {
    if (!suspendProductLink) return;
    setPendingConfirmation(null);
    suspendProductMutation.mutate(
      { link: suspendProductLink },
      {
        onSuccess: () => {
          onLifecycleEvent?.({ type: "suspended" });
          suspendProductMutation.reset();
        },
        onError: (err) => {
          onLifecycleEvent?.({
            type: "suspendFailed",
            message: formatError(err, "Failed to suspend product"),
          });
          suspendProductMutation.reset();
        },
      },
    );
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="secondary" aria-label="Product actions">
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {hasStatusActions && (
            <DropdownMenuGroup>
              {publishProductLink && (
                <DropdownMenuItem
                  disabled={publishProductMutation.isPending}
                  onClick={handleOnPublish}
                >
                  <CircleCheck />
                  Publish
                </DropdownMenuItem>
              )}
              {suspendProductLink && (
                <DropdownMenuItem
                  disabled={suspendProductMutation.isPending}
                  onClick={() => setPendingConfirmation("suspend")}
                >
                  <CirclePause />
                  Suspend
                </DropdownMenuItem>
              )}
            </DropdownMenuGroup>
          )}
          {hasStatusActions && hasArchiveActions && <DropdownMenuSeparator />}
          {hasArchiveActions && (
            <DropdownMenuGroup>
              {productRestoreLink && (
                <>
                  <DropdownMenuItem
                    disabled={restoreProductMutation.isPending}
                    onClick={() => handleOnRestore("DRAFT")}
                  >
                    <RotateCcw />
                    Restore as Draft
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={restoreProductMutation.isPending}
                    onClick={() => handleOnRestore("ACTIVE")}
                  >
                    <RotateCcw />
                    Restore as Active
                  </DropdownMenuItem>
                </>
              )}
              {productDeleteLink && (
                <DropdownMenuItem
                  variant="destructive"
                  disabled={deleteProductMutation.isPending}
                  onClick={() => setPendingConfirmation("archive")}
                >
                  <Archive />
                  Archive
                </DropdownMenuItem>
              )}
            </DropdownMenuGroup>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog
        open={pendingConfirmation !== null}
        onOpenChange={(open) => {
          if (!open) setPendingConfirmation(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingConfirmation === "suspend" ? "Suspend product?" : "Archive product?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingConfirmation === "suspend"
                ? "Suspending hides this product from customers until you publish it again."
                : "Archiving removes this product from public storefronts while preserving order and inventory history. You can restore it later."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            {pendingConfirmation === "suspend" ? (
              <AlertDialogAction onClick={handleOnSuspend}>Suspend</AlertDialogAction>
            ) : (
              <AlertDialogAction variant="destructive" onClick={handleArchive}>
                Archive
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
