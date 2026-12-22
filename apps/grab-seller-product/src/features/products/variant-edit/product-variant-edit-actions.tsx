import { useState } from "react";
import { HateoasLink, resolveLink, SellerApiLinks } from "@khinemyaezin/seller-api";
import {
  useProductVariantDeleteMutation,
  useProductVariantRestoreMutation,
} from "@/features/products/api/use-products";
import { ProductLifecycleEvent } from "@/features/products/types";
import { Ellipsis, RotateCcw, Trash2 } from "lucide-react";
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
  DropdownMenuTrigger,
} from "@khinemyaezin/seller-ui/components/dropdown-menu";
import { formatError } from "@/features/products/lib/error-formatter";

export type ProductVariantActionsMenuProps = {
  productId: string;
  variantId?: string;
  links?: Record<string, HateoasLink>;
  onLifecycleEvent?: (event: ProductLifecycleEvent) => void;
};

export default function ProductVariantActionsMenu({
  productId,
  variantId,
  links,
  onLifecycleEvent,
}: ProductVariantActionsMenuProps) {
  const variantDeleteLink = resolveLink(links, SellerApiLinks.pending.deleteVariant);
  const variantRestoreLink = resolveLink(links, SellerApiLinks.pending.restoreVariant);

  const deleteVariantMutation = useProductVariantDeleteMutation();
  const restoreVariantMutation = useProductVariantRestoreMutation();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  function handleDelete() {
    if (!variantDeleteLink) return;
    setConfirmDeleteOpen(false);
    deleteVariantMutation.mutate(
      { link: variantDeleteLink, productId, variantId },
      {
        onSuccess: () => {
          onLifecycleEvent?.({ type: "deleted" });
          deleteVariantMutation.reset();
        },
        onError: (err) => {
          onLifecycleEvent?.({
            type: "deleteFailed",
            message: formatError(err, "Failed to delete variant"),
          });
          deleteVariantMutation.reset();
        },
      },
    );
  }

  function handleOnRestore() {
    if (!variantRestoreLink) return;
    restoreVariantMutation.mutate(
      { link: variantRestoreLink, productId },
      {
        onSuccess: () => {
          onLifecycleEvent?.({ type: "restored" });
          restoreVariantMutation.reset();
        },
        onError: (err) => {
          onLifecycleEvent?.({
            type: "restoreFailed",
            message: formatError(err, "Failed to restore variant"),
          });
          restoreVariantMutation.reset();
        },
      },
    );
  }

  if (!variantDeleteLink && !variantRestoreLink) return null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="secondary" aria-label="Variant actions">
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuGroup>
            {variantRestoreLink && (
              <DropdownMenuItem
                disabled={restoreVariantMutation.isPending}
                onClick={handleOnRestore}
              >
                <RotateCcw />
                Restore
              </DropdownMenuItem>
            )}
            {variantDeleteLink && (
              <DropdownMenuItem
                variant="destructive"
                disabled={deleteVariantMutation.isPending}
                onClick={() => setConfirmDeleteOpen(true)}
              >
                <Trash2 />
                Delete
              </DropdownMenuItem>
            )}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete variant?</AlertDialogTitle>
            <AlertDialogDescription>
              Deleting this variant removes it from sale. Products require at least one active
              variant.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export { ProductVariantActionsMenu as ProductVariantEditActions };
export type { ProductVariantActionsMenuProps as ProductVariantEditActionsProps };
