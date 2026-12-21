import { useFormContext, useWatch } from "react-hook-form";
import { Switch } from "@khinemyaezin/seller-ui/components/switch";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "@khinemyaezin/seller-ui/components/field";
import { useSalesChannelLink } from "@/features/products/api/sales-channel-link";
import { useSalesChannels } from "@/features/products/api/use-sales-channels";
import {
  isSellerFacingChannel,
  salesChannelLabel,
} from "@/features/products/lib/sales-channel-label";
import type { ProductVariantForm } from "@/features/products/types";

export type ProductVariantChannelsFieldSetProps = {
  productStatus?: string;
};

export default function ProductVariantChannelsFieldSet({
  productStatus,
}: ProductVariantChannelsFieldSetProps) {
  const {
    control,
    setValue,
    formState: { isSubmitting },
  } = useFormContext<ProductVariantForm>();
  const salesChannelLink = useSalesChannelLink();
  const { data: channels = [] } = useSalesChannels(salesChannelLink);
  const selectedIds = useWatch({ control, name: "salesChannelIds" }) ?? [];
  const canManage = productStatus === "ACTIVE";

  const rows = channels.filter((channel) => isSellerFacingChannel(channel.type));
  if (rows.length === 0) {
    return null;
  }

  const toggle = (channelId: string, currentlyPublished: boolean) => {
    if (!canManage) {
      return;
    }
    const next = currentlyPublished
      ? selectedIds.filter((id) => id !== channelId)
      : [...selectedIds, channelId];
    setValue("salesChannelIds", next, { shouldDirty: true, shouldTouch: true });
  };

  return (
    <FieldSet>
      <FieldLegend>Sales Channels</FieldLegend>
      <FieldDescription>
        {canManage
          ? "Choose which storefronts this variant is published to."
          : "Publish the product before managing sales channels."}
      </FieldDescription>
      <FieldGroup className="gap-0">
        {rows.map((channel, index) => {
          const published = selectedIds.includes(channel.salesChannelId);
          const inputId = `variant-channel-${channel.salesChannelId}`;
          const label = channel.name.trim() || salesChannelLabel(channel.type);
          return (
            <div key={channel.salesChannelId}>
              {index > 0 ? <FieldSeparator /> : null}
              <Field orientation="horizontal" className="py-3">
                <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
                <Switch
                  id={inputId}
                  checked={published}
                  disabled={isSubmitting || !canManage}
                  onCheckedChange={() => toggle(channel.salesChannelId, published)}
                />
              </Field>
            </div>
          );
        })}
      </FieldGroup>
    </FieldSet>
  );
}
