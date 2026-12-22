import { useQuery } from "@tanstack/react-query";
import { resolveUrlTemplate, type HateoasLink } from "@khinemyaezin/seller-api";
import { useApi } from "@khinemyaezin/seller-ui";
import { catalogService } from "./catalog";
import type {
  QuickListingContextResponse,
  QuickListingDetailResponse,
} from "@/features/products/types";

export const quickListingKeys = {
  context: (href?: string) => ["quick-listing-context", href] as const,
  detail: (productId?: string, href?: string) =>
    ["product", productId, "quick-listing", href] as const,
};

export function useQuickListingContext(link: HateoasLink | undefined, enabled = true) {
  const api = useApi();
  return useQuery<QuickListingContextResponse, Error>({
    queryKey: quickListingKeys.context(link?.href),
    queryFn: () => catalogService.getQuickListingContext(api, link!),
    enabled: Boolean(link) && enabled,
    refetchInterval: (query) =>
      query.state.data?.provisioningReadiness === "PROVISIONING" ? 2000 : false,
  });
}

export function useQuickListingDetail(
  linkTemplate: HateoasLink | undefined,
  productId: string | undefined,
  enabled = true,
) {
  const api = useApi();
  const expanded =
    linkTemplate && productId ? resolveUrlTemplate({ productId }, linkTemplate) : undefined;
  return useQuery<QuickListingDetailResponse, Error>({
    queryKey: quickListingKeys.detail(productId, expanded?.href),
    queryFn: () => catalogService.getQuickListing(api, expanded!),
    enabled: Boolean(expanded) && enabled,
  });
}
