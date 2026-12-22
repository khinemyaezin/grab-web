import { Link } from "react-router";
import { CheckCircle2, ExternalLink } from "lucide-react";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@khinemyaezin/seller-ui/components/card";
import type { QuickListingOutcome } from "@/features/products/types";

export type QuickListingOutcomeCardProps = {
  outcome: QuickListingOutcome;
  onCreateAnother: () => void;
};

export function QuickListingOutcomeCard({
  outcome,
  onCreateAnother,
}: QuickListingOutcomeCardProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2 text-primary">
          <CheckCircle2 className="size-5" />
          <CardTitle>{outcome.published ? "Your item is live" : "Draft saved"}</CardTitle>
        </div>
        <CardDescription>
          {outcome.published
            ? "Shoppers can now view and buy this item in your store."
            : "You can finish editing and publish whenever you are ready."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-3">
        {outcome.published && outcome.publicStorePath ? (
          <Button asChild>
            <a href={outcome.publicStorePath} target="_blank" rel="noopener noreferrer">
              View in my store <ExternalLink className="ml-1.5 size-4" />
            </a>
          </Button>
        ) : null}
        <Button variant="outline" asChild>
          <Link to={outcome.productId}>Edit listing</Link>
        </Button>
        <Button variant="ghost" type="button" onClick={onCreateAnother}>
          List another item
        </Button>
      </CardContent>
    </Card>
  );
}
