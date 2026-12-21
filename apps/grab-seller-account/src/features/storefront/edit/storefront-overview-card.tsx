import { useCallback, useEffect, useState } from "react";
import { CheckIcon, CopyIcon, ExternalLinkIcon, StoreIcon } from "lucide-react";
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
  InfoField,
  InfoFieldGroup,
  InfoFieldLabel,
  InfoFieldValue,
} from "@khinemyaezin/seller-ui/components/info-field";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@khinemyaezin/seller-ui/components/item";
import { usePlatform } from "@khinemyaezin/seller-ui";
import type {
  StorefrontLifecycleEvent,
  StorefrontResponse,
  StorefrontStatus,
} from "@/features/storefront/types";
import { formatSellerTypeLabel } from "@/features/storefront/lib/format-seller-type";
import { buildPublicStoreUrl } from "@/features/storefront/lib/public-store-url";

const STATUS_BADGE_VARIANT: Record<
  StorefrontStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  DRAFT: "outline",
  ACTIVE: "default",
  SUSPENDED: "destructive",
  CLOSED: "secondary",
};

const STATUS_DESCRIPTION: Record<StorefrontStatus, string> = {
  DRAFT: "Draft — not yet visible to shoppers.",
  ACTIVE: "Active — open to shoppers at your public store link.",
  SUSPENDED:
    "Suspended — shoppers see Store Unavailable and cannot place new orders. Existing orders and catalog stay accessible.",
  CLOSED: "Closed — permanently offline and read-only. Historical orders remain preserved.",
};

export type StorefrontOverviewCardProps = {
  storefront: StorefrontResponse;
  onLifecycleEvent?: (event: StorefrontLifecycleEvent) => void;
};

export function StorefrontOverviewCard({
  storefront,
  onLifecycleEvent,
}: StorefrontOverviewCardProps) {
  const platform = usePlatform();
  const [copied, setCopied] = useState(false);

  const publicUrl = buildPublicStoreUrl(storefront.slug, platform?.config?.storefrontBaseUrl);
  const sellerTypeLabel = formatSellerTypeLabel(storefront.sellerType);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      onLifecycleEvent?.({ type: "linkCopied" });
    } catch {
      onLifecycleEvent?.({ type: "linkCopyFailed" });
    }
  }, [onLifecycleEvent, publicUrl]);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {storefront.logoUrl ? (
              <img
                src={storefront.logoUrl}
                alt={`${storefront.name} logo`}
                className="size-12 rounded-lg border object-cover"
              />
            ) : (
              <div className="flex size-12 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
                <StoreIcon className="size-5" />
              </div>
            )}
            <div className="space-y-1">
              <CardTitle>{storefront.name}</CardTitle>
              <CardDescription>{STATUS_DESCRIPTION[storefront.status]}</CardDescription>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={STATUS_BADGE_VARIANT[storefront.status]}>{storefront.status}</Badge>
            <Badge variant="outline">{sellerTypeLabel}</Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {storefront.lifecycleReason ? (
          <p className="rounded-md border bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
            Reason: {storefront.lifecycleReason}
          </p>
        ) : null}

        <InfoFieldGroup>
          <InfoField>
            <InfoFieldLabel>Website sales channel</InfoFieldLabel>
            <InfoFieldValue>
              {storefront.salesChannelName ??
                (storefront.salesChannelId ? storefront.salesChannelId : "Provisioning...")}
            </InfoFieldValue>
          </InfoField>
          <InfoField>
            <InfoFieldLabel>Regional currency</InfoFieldLabel>
            <InfoFieldValue>{storefront.currencyCode ?? "Pending region binding"}</InfoFieldValue>
          </InfoField>
        </InfoFieldGroup>

        <Item variant="outline" size="sm">
          <ItemContent className="min-w-0">
            <ItemTitle className="text-xs font-medium text-muted-foreground">
              Public store link
            </ItemTitle>
            <ItemDescription className="truncate font-mono text-sm text-foreground">
              {publicUrl}
            </ItemDescription>
          </ItemContent>
          <ItemActions className="shrink-0">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              aria-label={copied ? "Copied" : "Copy link"}
              onClick={handleCopy}
            >
              {copied ? <CheckIcon className="size-4" /> : <CopyIcon className="size-4" />}
            </Button>
            {storefront.status === "ACTIVE" ? (
              <Button type="button" variant="secondary" size="sm" asChild>
                <a
                  href={publicUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open store"
                >
                  <ExternalLinkIcon className="size-4" />
                </a>
              </Button>
            ) : null}
          </ItemActions>
        </Item>
      </CardContent>
    </Card>
  );
}
