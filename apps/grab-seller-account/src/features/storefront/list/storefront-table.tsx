import { useCallback } from "react";
import { CopyIcon, Ellipsis, StoreIcon } from "lucide-react";
import { Link } from "react-router";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@khinemyaezin/seller-ui/components/table";
import { Badge } from "@khinemyaezin/seller-ui/components/badge";
import { hasLink, resolveLink, SellerApiLinks, type HateoasLink } from "@khinemyaezin/seller-api";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@khinemyaezin/seller-ui/components/dropdown-menu";
import { Button } from "@khinemyaezin/seller-ui/components/index";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import { usePlatform } from "@khinemyaezin/seller-ui";
import { useStorefronts } from "@/features/storefront/api/use-storefronts";
import { buildPublicStoreUrl } from "@/features/storefront/lib/public-store-url";
import type {
  StorefrontLifecycleEvent,
  StorefrontResponse,
  StorefrontStatus,
} from "@/features/storefront/types";

const STATUS_VARIANT: Record<
  StorefrontStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  DRAFT: "outline",
  ACTIVE: "default",
  SUSPENDED: "destructive",
  CLOSED: "secondary",
};

export type StorefrontTableProps = {
  link?: HateoasLink;
  onLifecycleEvent?: (event: StorefrontLifecycleEvent) => void;
};

export function StorefrontTable({ link, onLifecycleEvent }: StorefrontTableProps) {
  const { data, isLoading, isError } = useStorefronts(link);
  const storefronts = data?._embedded?.storefrontResponseList ?? [];

  return (
    <QueryState isLoading={isLoading} isError={isError} errorMessage="Failed to load storefronts.">
      {storefronts.length === 0 ? (
        <NoStorefronts />
      ) : (
        <Table className="[&_tr>*:first-child]:pl-(--card-spacing) [&_tr>*:last-child]:pr-(--card-spacing)">
          <TableHeader>
            <TableRow className="bg-muted">
              <TableHead>Storefront</TableHead>
              <TableHead>Public link</TableHead>
              <TableHead>Status</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {storefronts.map((storefront) => (
              <StorefrontTableRow
                key={storefront.storefrontId}
                storefront={storefront}
                onLifecycleEvent={onLifecycleEvent}
              />
            ))}
          </TableBody>
        </Table>
      )}
    </QueryState>
  );
}

type StorefrontTableRowProps = {
  storefront: StorefrontResponse;
  onLifecycleEvent?: (event: StorefrontLifecycleEvent) => void;
};

function StorefrontTableRow({ storefront, onLifecycleEvent }: StorefrontTableRowProps) {
  const platform = usePlatform();
  const canOpen =
    hasLink(storefront._links, SellerApiLinks.discovery.self) ||
    hasLink(storefront._links, SellerApiLinks.storefront.updateStorefront);

  const publicUrl = buildPublicStoreUrl(storefront.slug, platform?.config?.storefrontBaseUrl);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      onLifecycleEvent?.({ type: "linkCopied" });
    } catch {
      onLifecycleEvent?.({ type: "linkCopyFailed" });
    }
  }, [onLifecycleEvent, publicUrl]);

  return (
    <TableRow>
      <TableCell>
        <div className="flex items-center gap-3">
          {storefront.logoUrl ? (
            <img
              src={storefront.logoUrl}
              alt={`${storefront.name} logo`}
              className="size-8 rounded-md border object-cover"
            />
          ) : (
            <div className="flex size-8 items-center justify-center rounded-md border bg-muted text-muted-foreground">
              <StoreIcon className="size-4" />
            </div>
          )}
          {canOpen ? (
            <Link to={storefront.storefrontId} className="font-medium hover:underline">
              {storefront.name}
            </Link>
          ) : (
            <span className="font-medium">{storefront.name}</span>
          )}
        </div>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2 text-muted-foreground">
          <span className="font-mono text-xs">/s/{storefront.slug}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={`Copy link for ${storefront.name}`}
            onClick={handleCopy}
          >
            <CopyIcon className="size-3.5" />
          </Button>
        </div>
      </TableCell>
      <TableCell>
        <Badge variant={STATUS_VARIANT[storefront.status]}>{storefront.status}</Badge>
      </TableCell>
      <TableCell className="text-right">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost">
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuGroup>
              {resolveLink(storefront._links, SellerApiLinks.discovery.self) && (
                <DropdownMenuItem asChild>
                  <Link to={storefront.storefrontId}>Open</Link>
                </DropdownMenuItem>
              )}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
}

function NoStorefronts() {
  return (
    <div className="flex flex-col items-center justify-center gap-1 py-8 text-center">
      <p className="text-base font-semibold text-foreground">No storefronts yet</p>
      <p className="text-sm text-muted-foreground">
        Create a storefront to brand this merchant’s website channel. It is not the Grab
        marketplace.
      </p>
    </div>
  );
}
