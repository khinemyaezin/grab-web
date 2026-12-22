import { Link } from "react-router";
import { useCallback, useMemo, useState } from "react";
import {
  useProductSearch,
  useProductDeleteMutation,
  useProductRestoreMutation,
} from "@/features/products/api/use-products";
import { HateoasLink, hasLink, resolveLink, SellerApiLinks } from "@khinemyaezin/seller-api";
import {
  ProductFilterFormValue,
  ProductLifecycleEvent,
  ProductSearchResponse,
} from "@/features/products/types";
import { Pager } from "@khinemyaezin/seller-ui/components/pager";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@khinemyaezin/seller-ui/components/table";
import { Badge, Button, QueryState } from "@khinemyaezin/seller-ui/components/index";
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
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenu,
} from "@khinemyaezin/seller-ui/components/dropdown-menu";
import { Ellipsis, ImageIcon } from "lucide-react";
import {
  formatProductStatus,
  getProductStatusBadgeClass,
} from "@/features/products/ui/product-status";
import {
  conditionBadgeVariant,
  formatConditionLabel,
} from "@/features/products/lib/condition-validation";
import { useSalesChannelLink } from "@/features/products/api/sales-channel-link";
import { useSalesChannels } from "@/features/products/api/use-sales-channels";
import {
  isSellerFacingChannel,
  salesChannelLabel,
} from "@/features/products/lib/sales-channel-label";
import { formatError } from "@/features/products/lib/error-formatter";
import type { ProductPublication } from "@/features/products/types";

type FeatureProduct = {
  productId: string;
  name: string;
  status: string;
  condition?: string;
  slug: string;
  categoryName: string;
  thumbnailUrl?: string | null;
  publications?: ProductPublication[];
  _links?: Record<string, HateoasLink>;
};

export type ProductTableProps = {
  link: HateoasLink;
  filter: ProductFilterFormValue;
  useQuickEdit?: boolean;
  onPageChange?: (page: number) => void;
  onLifecycleEvent?: (event: ProductLifecycleEvent) => void;
};

function transformToProducts(data?: ProductSearchResponse): FeatureProduct[] {
  const items = data?._embedded?.productSummaryResponseList ?? [];
  return items.map((product) => ({
    productId: product.productId,
    name: product.productName,
    status: product.status,
    condition: product.condition,
    slug: product.slug,
    categoryName: product.categoryName,
    thumbnailUrl: product.thumbnail?.url,
    publications: product.publications,
    _links: product._links,
  }));
}

export default function ProductTable({
  link,
  filter,
  useQuickEdit = false,
  onPageChange,
  onLifecycleEvent,
}: ProductTableProps) {
  const searchQuery = useProductSearch(link, filter);
  const { data } = searchQuery;
  const deleteProductMutation = useProductDeleteMutation();
  const restoreProductMutation = useProductRestoreMutation();
  const [archiveTarget, setArchiveTarget] = useState<{
    productId: string;
    link: HateoasLink;
    name: string;
  } | null>(null);
  const products = useMemo(() => transformToProducts(data), [data]);
  const salesChannelLink = useSalesChannelLink();
  const { data: channels = [] } = useSalesChannels(salesChannelLink);

  const handleConfirmArchive = useCallback(() => {
    if (!archiveTarget) return;
    const target = archiveTarget;
    setArchiveTarget(null);
    deleteProductMutation.mutate(
      { link: target.link, productId: target.productId },
      {
        onSuccess: () => onLifecycleEvent?.({ type: "archived", name: target.name }),
        onError: (err) =>
          onLifecycleEvent?.({
            type: "archiveFailed",
            name: target.name,
            message: formatError(err, `Failed to archive ${target.name}`),
          }),
      },
    );
  }, [archiveTarget, deleteProductMutation, onLifecycleEvent]);

  const handleOnRestore = useCallback(
    (restoreLink: HateoasLink, targetStatus: "DRAFT" | "ACTIVE") => {
      restoreProductMutation.mutate(
        { link: restoreLink, targetStatus },
        {
          onSuccess: () => onLifecycleEvent?.({ type: "restored" }),
          onError: (err) =>
            onLifecycleEvent?.({
              type: "restoreFailed",
              message: formatError(err, "Failed to restore product"),
            }),
        },
      );
    },
    [restoreProductMutation, onLifecycleEvent],
  );

  const showPagination = (data?.page.totalPages ?? 0) > 1;

  return (
    <QueryState
      isLoading={searchQuery.isLoading}
      isError={searchQuery.isError}
      errorMessage={formatError(searchQuery.error, "Failed to load products.")}
    >
      {products.length === 0 ? (
        <NoProduct />
      ) : (
        <Table className="[&_tr>*:first-child]:pl-(--card-spacing) [&_tr>*:last-child]:pr-(--card-spacing)">
          <TableHeader>
            <TableRow className="bg-muted">
              <TableHead className="w-[48px]"></TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Condition</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Channels</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map((product) => {
              const deleteLink = resolveLink(product._links, SellerApiLinks.product.deleteProduct);
              const restoreLink = resolveLink(
                product._links,
                SellerApiLinks.pending.restoreProduct,
              );
              const hasActions =
                Boolean(deleteLink) ||
                hasLink(product._links, SellerApiLinks.pending.restoreProduct);
              return (
                <TableRow key={product.productId}>
                  <TableCell>
                    <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-md bg-secondary">
                      {product.thumbnailUrl ? (
                        <img
                          src={product.thumbnailUrl}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="grid grid-rows-2 gap-1">
                    <Link
                      to={useQuickEdit ? `quick-list/${product.productId}` : product.productId}
                      className="font-medium hover:underline"
                    >
                      {product.name}
                    </Link>
                    <span className="font-normal text-muted-foreground">
                      {product.categoryName}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={conditionBadgeVariant(product.condition)}>
                      {formatConditionLabel(product.condition)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getProductStatusBadgeClass(product.status)}>
                      {formatProductStatus(product.status)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <PublishedChannelBadges
                      publications={product.publications}
                      channels={channels}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    {hasActions && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" aria-label={`Actions for ${product.name}`}>
                            <Ellipsis />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuGroup>
                            {deleteLink && (
                              <DropdownMenuItem
                                variant="destructive"
                                disabled={deleteProductMutation.isPending}
                                onClick={() =>
                                  setArchiveTarget({
                                    productId: product.productId,
                                    link: deleteLink,
                                    name: product.name,
                                  })
                                }
                              >
                                Archive
                              </DropdownMenuItem>
                            )}

                            {restoreLink && (
                              <>
                                <DropdownMenuItem
                                  disabled={restoreProductMutation.isPending}
                                  onClick={() => handleOnRestore(restoreLink, "DRAFT")}
                                >
                                  Restore as Draft
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  disabled={restoreProductMutation.isPending}
                                  onClick={() => handleOnRestore(restoreLink, "ACTIVE")}
                                >
                                  Restore as Active
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
          {showPagination && (
            <TableFooter className="bg-transparent">
              <TableRow>
                <TableCell colSpan={6} className="px-(--card-spacing)">
                  <div className="flex w-full items-center justify-between py-3">
                    <span className="text-muted-foreground grow">
                      Showing {data?.page ? data.page.number * data.page.size + 1 : 0} -{" "}
                      {data?.page ? data.page.number * data.page.size + products.length : 0} of{" "}
                      {data?.page?.totalElements} products
                    </span>
                    {data?.page && (
                      <Pager className="justify-end" onPageChange={onPageChange} {...data?.page} />
                    )}
                  </div>
                </TableCell>
              </TableRow>
            </TableFooter>
          )}
        </Table>
      )}

      <AlertDialog
        open={archiveTarget !== null}
        onOpenChange={(open) => {
          if (!open) setArchiveTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive product?</AlertDialogTitle>
            <AlertDialogDescription>
              {archiveTarget
                ? `Archiving "${archiveTarget.name}" removes it from public storefronts while preserving historical orders and stock records. You can restore it later.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleConfirmArchive}>
              Archive
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </QueryState>
  );
}

function PublishedChannelBadges({
  publications,
  channels,
}: {
  publications?: ProductPublication[];
  channels: { salesChannelId: string; type: string }[];
}) {
  const labels = (publications ?? [])
    .map((publication) =>
      channels.find((channel) => channel.salesChannelId === publication.salesChannelId),
    )
    .filter(
      (channel): channel is { salesChannelId: string; type: string } =>
        !!channel && isSellerFacingChannel(channel.type),
    )
    .map((channel) => salesChannelLabel(channel.type));

  if (labels.length === 0) {
    return <span className="text-muted-foreground">—</span>;
  }

  return (
    <div className="flex flex-wrap gap-1">
      {labels.map((label) => (
        <Badge key={label} variant="secondary">
          {label}
        </Badge>
      ))}
    </div>
  );
}

function NoProduct() {
  return (
    <div className="flex flex-col items-center justify-center gap-1 py-8 text-center">
      <p className="text-base font-semibold text-foreground">No products found</p>
      <p className="text-sm text-muted-foreground">Try changing the filters or search term</p>
    </div>
  );
}
