import { describe, expect, it } from "vitest";
import { buildUpdateStorefrontProfileRequest } from "./update-storefront-profile-request";
import type { StorefrontFormValues } from "@/features/storefront/types";

describe("buildUpdateStorefrontProfileRequest", () => {
  it("trims whitespace and normalizes bio and media keys", () => {
    const values: StorefrontFormValues = {
      name: "  Renamed Store  ",
      slug: "  Renamed-Store  ",
      bio: "   ",
      logo: [
        {
          id: "logo-1",
          url: "https://cdn.example.com/logo.png",
          storageKey: "merchants/m1/storefronts/sf1/logo/l1.png",
          contentType: "image/png",
          rank: 0,
        },
      ],
      banner: [],
    };

    const result = buildUpdateStorefrontProfileRequest(values);

    expect(result).toEqual({
      name: "Renamed Store",
      slug: "renamed-store",
      bio: null,
      logoStorageKey: "merchants/m1/storefronts/sf1/logo/l1.png",
      bannerStorageKey: null,
    });
  });
});
