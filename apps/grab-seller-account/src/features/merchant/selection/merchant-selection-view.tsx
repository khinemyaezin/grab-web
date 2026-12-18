import {
  FieldLegend,
  FieldSet,
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@khinemyaezin/seller-ui/components/index";
import { ChevronRightIcon } from "lucide-react";
import { Link } from "react-router";
import { routes } from "@khinemyaezin/seller-contracts";
import { PendingInvitationsBanner } from "@/features/staff/invitations/pending-invitations-banner";
import type { InvitationsLifecycleEvent } from "@/features/staff/types";

export type MerchantTypeSelectionViewProps = {
  onInvitationsLifecycleEvent?: (event: InvitationsLifecycleEvent) => void;
};

export default function MerchantTypeSelectionView({
  onInvitationsLifecycleEvent,
}: MerchantTypeSelectionViewProps) {
  const items = [
    {
      title: "Casual C2C Seller",
      description: "For individuals selling personal or secondhand items.",
      route: routes.individualOnboarding,
    },
    {
      title: "3P Business Merchant (B2C)",
      description: "For registered retail brands, boutiques, and business shops.",
      route: routes.retailerOnboarding,
    },
  ];
  return (
    <div className="w-full max-w-md space-y-6">
      <PendingInvitationsBanner onLifecycleEvent={onInvitationsLifecycleEvent} />
      <FieldSet>
        <FieldLegend>What type of business do you have?</FieldLegend>
        <div className="flex w-full flex-col gap-3">
          {items.map((value) => (
            <Item variant="outline" key={value.route} asChild>
              <Link to={value.route}>
                <ItemContent>
                  <ItemTitle>{value.title}</ItemTitle>
                  <ItemDescription>{value.description}</ItemDescription>
                </ItemContent>
                <ItemActions>
                  <ChevronRightIcon className="size-4" />
                </ItemActions>
              </Link>
            </Item>
          ))}
        </div>
      </FieldSet>
    </div>
  );
}
