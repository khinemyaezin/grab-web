import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowLeftIcon } from "lucide-react";
import { resolveLink, SellerApiLinks } from "@khinemyaezin/seller-api";
import { usePlatform } from "@khinemyaezin/seller-ui";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { ButtonGroup } from "@khinemyaezin/seller-ui/components/button-group";
import { Card, CardContent } from "@khinemyaezin/seller-ui/components/card";
import { QueryState } from "@khinemyaezin/seller-ui/components/query-state";
import { Header } from "@khinemyaezin/seller-ui/layout/header";
import { useQuickListingContext } from "@/features/products/api/use-quick-listing";
import { useRoot } from "@/features/products/api/use-root";
import { formatError } from "@/features/products/lib/error-formatter";
import { QuickListingCreateForm } from "./quick-listing-create-form";
import { QuickListingOutcomeCard } from "./quick-listing-outcome-card";
import { useQuickListingCreateEvents } from "./use-quick-listing-create-events";

export default function QuickListingCreatePage() {
  const platform = usePlatform();
  const navigate = useNavigate();
  const rootQuery = useRoot();
  const createSellableProductLink = rootQuery.data?.createSellableProduct;
  const quickListingContextLink = rootQuery.data?.getQuickListingContext;
  const contextQuery = useQuickListingContext(quickListingContextLink);
  const { outcome, setOutcome, handleEvent } = useQuickListingCreateEvents();
  const [formKey, setFormKey] = useState(0);

  useEffect(() => {
    if (!platform?.events?.subscribe) return;
    const unsubs = [
      platform.events.subscribe("form:discard:v1", () => {
        navigate("..");
      }),
    ];
    return () => unsubs.forEach((unsub) => unsub());
  }, [navigate, platform?.events]);

  const contextSubmitLink = resolveLink(
    contextQuery.data?._links,
    SellerApiLinks.workflow.createSellableProduct,
  );
  const effectiveCreateLink = contextSubmitLink ?? createSellableProductLink;
  const isReady =
    contextQuery.data?.provisioningReadiness === "READY" &&
    (!contextQuery.data?._links || Boolean(contextSubmitLink));

  const canQuickCreate = Boolean(quickListingContextLink && effectiveCreateLink);
  const isLoading =
    rootQuery.isLoading || (Boolean(quickListingContextLink) && contextQuery.isLoading);
  const isError = rootQuery.isError || contextQuery.isError;
  const errorMessage = rootQuery.isError
    ? "Failed to load catalog."
    : formatError(contextQuery.error, "Failed to load listing setup.");

  return (
    <div className="container mx-auto max-w-2xl lg:max-w-2xl p-6">
      <Header title="List an Item" description="Post a single item to your store in seconds.">
        <ButtonGroup>
          <Button type="button" variant="secondary" asChild>
            <Link to=".." className="flex gap-2 items-center">
              <ArrowLeftIcon />
            </Link>
          </Button>
        </ButtonGroup>
      </Header>
      <QueryState isLoading={isLoading} isError={isError} errorMessage={errorMessage}>
        {canQuickCreate && effectiveCreateLink ? (
          outcome ? (
            <QuickListingOutcomeCard
              outcome={outcome}
              onCreateAnother={() => {
                setOutcome(null);
                setFormKey((prev) => prev + 1);
              }}
            />
          ) : (
            <QuickListingCreateForm
              key={formKey}
              createLink={effectiveCreateLink}
              context={contextQuery.data}
              isReady={isReady}
              onLifecycleEvent={handleEvent}
            />
          )
        ) : (
          <Card>
            <CardContent>
              <p className="text-sm text-muted-foreground">Quick listing is not available.</p>
            </CardContent>
          </Card>
        )}
      </QueryState>
    </div>
  );
}
