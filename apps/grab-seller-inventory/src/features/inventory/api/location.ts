import type { PlatformApiClient } from "@khinemyaezin/seller-contracts";
import type { HateoasLink } from "@khinemyaezin/seller-api";
import type {
  LocationResponse,
  LocationsResponse,
  CreateLocationRequest,
  UpdateLocationRequest,
  LocationsFilterForm,
} from "@/features/inventory/types";
import type { Pageable } from "@khinemyaezin/seller-api";

export const locationService = {
  createLocation: (
    api: PlatformApiClient,
    link: HateoasLink,
    request: CreateLocationRequest,
    headers?: Record<string, string>,
  ) => api.followLink<LocationResponse>(link, "POST", request, undefined, headers),

  getLocation: (api: PlatformApiClient, link: HateoasLink, headers?: Record<string, string>) =>
    api.followLink<LocationResponse>(link, "GET", undefined, undefined, headers),

  getLocationByCode: (
    api: PlatformApiClient,
    link: HateoasLink,
    headers?: Record<string, string>,
  ) => api.followLink<LocationResponse>(link, "GET", undefined, undefined, headers),

  searchLocations: async (
    api: PlatformApiClient,
    link: HateoasLink,
    filters?: LocationsFilterForm & Pageable,
  ): Promise<LocationsResponse> => {
    const params: Record<string, string> = {};
    if (filters?.query) {
      params.query = filters.query;
    }
    if (filters?.type) {
      params.type = filters.type;
    }
    if (filters?.active !== undefined) {
      params.active = String(filters.active);
    }
    if (filters?.page !== undefined) {
      params.page = String(filters.page);
    }
    if (filters?.size !== undefined) {
      params.size = String(filters.size);
    }
    const response = await api.followLink<LocationsResponse>(
      link,
      "GET",
      undefined,
      Object.keys(params).length > 0 ? params : undefined,
    );
    const locations =
      response?._embedded?.locationResponseList ??
      response?._embedded?.facilityLocationResponseList ??
      [];
    return {
      ...response,
      _embedded: {
        ...response?._embedded,
        locationResponseList: locations,
      },
    };
  },

  removeLocation: (api: PlatformApiClient, link: HateoasLink, headers?: Record<string, string>) =>
    api.followLink<void>(link, "DELETE", undefined, undefined, headers),

  activate: (api: PlatformApiClient, link: HateoasLink, headers?: Record<string, string>) =>
    api.followLink<LocationResponse>(link, "PATCH", undefined, undefined, headers),

  deactivate: (api: PlatformApiClient, link: HateoasLink, headers?: Record<string, string>) =>
    api.followLink<LocationResponse>(link, "PATCH", undefined, undefined, headers),

  update: (
    api: PlatformApiClient,
    link: HateoasLink,
    body: UpdateLocationRequest,
    headers?: Record<string, string>,
  ) => api.followLink<LocationResponse>(link, "PATCH", body, undefined, headers),

  linkToChannel: (
    api: PlatformApiClient,
    link: HateoasLink,
    request: { salesChannelId: string },
    headers?: Record<string, string>,
  ) => api.followLink<LocationResponse>(link, "POST", request, undefined, headers),

  unlinkFromChannel: (
    api: PlatformApiClient,
    link: HateoasLink,
    request: { salesChannelId: string },
    headers?: Record<string, string>,
  ) => api.followLink<LocationResponse>(link, "POST", request, undefined, headers),
};
