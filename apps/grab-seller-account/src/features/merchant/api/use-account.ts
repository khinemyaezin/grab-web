import { ApiError, HateoasLink } from "@khinemyaezin/seller-api";
import { useApi } from "@khinemyaezin/seller-ui";
import { useMutation, useQuery } from "@tanstack/react-query";
import type {
  CreateSellerAccountResponse,
  C2CApplicationStatusResponse,
  SubmitSellerAccountResponse,
  RetailerApplicationStatusResponse,
  CreateAccountRequest,
  UpdateBasicMerchantProfileRequest,
  UpdateC2cProfileRequest,
  UpdateRetailerRegistrationRequest,
} from "@/features/merchant/types";

export function useAccount() {
  const api = useApi();
  return useMutation<
    CreateSellerAccountResponse,
    Error,
    { link: HateoasLink; request: CreateAccountRequest }
  >({
    mutationFn: ({ link, request }) => api.followLink(link, "POST", request),
  });
}

export function useUpdateAccount() {
  const api = useApi();
  return useMutation<
    CreateSellerAccountResponse,
    Error,
    {
      link: HateoasLink;
      request:
        | UpdateBasicMerchantProfileRequest
        | UpdateC2cProfileRequest
        | UpdateRetailerRegistrationRequest;
    }
  >({
    mutationFn: ({ link, request }) => api.followLink(link, "PATCH", request),
  });
}

export function useC2CApplicationGet(link?: HateoasLink) {
  const api = useApi();
  return useQuery<C2CApplicationStatusResponse, ApiError>({
    queryKey: ["c2c-application", link?.href],
    queryFn: () => api.followLink(link!, "GET"),
    enabled: !!link,
  });
}

export function useRetailerApplicationGet(link?: HateoasLink) {
  const api = useApi();
  return useQuery<RetailerApplicationStatusResponse, ApiError>({
    queryKey: ["retailer-application", link?.href],
    queryFn: () => api.followLink(link!, "GET"),
    enabled: !!link,
  });
}

export function useAccountApplicationSubmit() {
  const api = useApi();
  return useMutation<
    SubmitSellerAccountResponse,
    Error,
    { link: HateoasLink; applicationId: string }
  >({
    mutationFn: ({ link, applicationId }) => api.followLink(link, "POST", { applicationId }),
  });
}
