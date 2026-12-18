import type {
  MerchantAggregate,
  MerchantAggregateLinks,
  MerchantRoot,
  OnboardingApplicationsLinks,
  RegionRootLinks,
} from "@/features/merchant/types";
import { useRegionEntryLink } from "@/app/account-entry-links";
import { useCurrentMerchantId } from "@/features/staff/use-current-merchant-id";
import { useApi, useEntryLink } from "@khinemyaezin/seller-ui";
import { useQuery } from "@tanstack/react-query";
import {
  fetchMerchantAggregate,
  fetchMerchantRoot,
  fetchOnboardingApplications,
  fetchRegionRoot,
} from "./discovery";

export function useRoot() {
  const api = useApi();
  const entryLink = useEntryLink();

  return useQuery<MerchantRoot>({
    queryKey: ["merchant-root", entryLink?.href],
    queryFn: () => fetchMerchantRoot(api, entryLink!),
    enabled: !!entryLink,
    staleTime: Infinity,
  });
}

export function useMerchantLink(rel: keyof MerchantRoot) {
  return useRoot().data?.[rel];
}

export function useOnboardingApplications() {
  const api = useApi();
  const rootQuery = useRoot();
  const onboardingLink = rootQuery.data?.getMerchantOnboarding;

  const onboardingQuery = useQuery<OnboardingApplicationsLinks>({
    queryKey: ["merchant-onboarding-applications", onboardingLink?.href],
    queryFn: () => fetchOnboardingApplications(api, onboardingLink!),
    enabled: !!onboardingLink,
    staleTime: Infinity,
  });

  return {
    ...onboardingQuery,
    isLoading: rootQuery.isLoading || (Boolean(onboardingLink) && onboardingQuery.isLoading),
    isError: rootQuery.isError || onboardingQuery.isError,
  };
}

export function useMerchantAggregate(merchantId?: string) {
  const api = useApi();
  const rootQuery = useRoot();
  const currentMerchantId = useCurrentMerchantId();
  const resolvedMerchantId = merchantId ?? currentMerchantId;
  const getMerchantLink = rootQuery.data?.getMerchant;

  const aggregateQuery = useQuery<MerchantAggregate>({
    queryKey: ["merchant-aggregate", resolvedMerchantId, getMerchantLink?.href],
    queryFn: () => fetchMerchantAggregate(api, getMerchantLink!, resolvedMerchantId!),
    enabled: Boolean(getMerchantLink && resolvedMerchantId),
    staleTime: 60_000,
  });

  return {
    ...aggregateQuery,
    merchantId: resolvedMerchantId,
    links: aggregateQuery.data?.links,
    isLoading:
      rootQuery.isLoading ||
      (Boolean(getMerchantLink && resolvedMerchantId) && aggregateQuery.isLoading),
    isError: rootQuery.isError || aggregateQuery.isError,
  };
}

export function useMerchantAggregateLink(rel: keyof MerchantAggregateLinks, merchantId?: string) {
  return useMerchantAggregate(merchantId).links?.[rel];
}

export function useRegionRoot() {
  const api = useApi();
  const regionLink = useRegionEntryLink();

  return useQuery<RegionRootLinks>({
    queryKey: ["region-root", regionLink?.href],
    queryFn: () => fetchRegionRoot(api, regionLink!),
    enabled: !!regionLink,
    staleTime: Infinity,
  });
}

export function useRegionCountriesLink() {
  return useRegionRoot().data?.listRegionCountries;
}
