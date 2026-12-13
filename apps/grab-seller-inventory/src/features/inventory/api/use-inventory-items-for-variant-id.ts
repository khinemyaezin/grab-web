import { useQuery } from "@tanstack/react-query";
import { useApi } from "@khinemyaezin/seller-ui";
import { itemService } from "./item";
import type { InventoryItemResponse } from "@/features/inventory/types";
import { useInventoryLink } from "./use-root";

export function useInventoryItemsForVariantId(variantId?: string) {
  const api = useApi();
  const searchLink = useInventoryLink("searchInventoryItems");
  const trimmed = variantId?.trim();

  return useQuery<InventoryItemResponse[]>({
    queryKey: ["inventory-items-for-variant-id", trimmed],
    queryFn: async () => {
      const search = await itemService.searchItems(api, searchLink!, {
        variantId: trimmed,
        page: 0,
        size: 100,
      });
      return search._embedded?.inventoryItemResponseList ?? [];
    },
    enabled: !!searchLink && !!trimmed,
    staleTime: 1000 * 60,
  });
}
