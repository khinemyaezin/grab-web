import { useQuery } from "@tanstack/react-query";
import { useApi } from "@khinemyaezin/seller-ui";
import { catalogService } from ".";
import type { HateoasLink } from "@khinemyaezin/seller-api";
import type { CategoryLeavesResult } from "@/features/products/types";
import { resolveUrlTemplate } from "@khinemyaezin/seller-api";

export type CategoryLeafSearchOptions = {
  c2cOnly?: boolean;
  allowEmptySearch?: boolean;
};

export function useCategoryLeaveSearch(
  categoriesLink: HateoasLink | undefined,
  search: string,
  options: CategoryLeafSearchOptions = {},
) {
  const api = useApi();
  const trimmedSearch = (search ?? "").trim();
  const params: Record<string, string> = {
    ...(trimmedSearch ? { name: trimmedSearch } : {}),
    ...(options.c2cOnly ? { listingRestriction: "OPEN" } : {}),
  };
  const expendLink = categoriesLink && resolveUrlTemplate(params, categoriesLink);
  return useQuery<CategoryLeavesResult, Error>({
    queryKey: ["categories", expendLink, trimmedSearch, Boolean(options.c2cOnly)],
    queryFn: async () => catalogService.getCategories(api, expendLink!),
    enabled: !!categoriesLink && (Boolean(options.allowEmptySearch) || trimmedSearch.length > 0),
    staleTime: 1000 * 60 * 5,
  });
}
