import { describe, expect, it } from "vitest";
import { toStorefrontFormValue } from "./to-storefront-form-value";
import type { StorefrontResponse } from "@/features/storefront/types";

describe("toStorefrontFormValue", () => {
  it("maps StorefrontResponse branding properties to form values", () => {
    const storefront: StorefrontResponse = {
      storefrontId: "sf-123",
      merchantId: "merch-456",
      name: "Flagship Outlet",
      slug: "flagship-outlet",
      bio: "Urban streetwear",
      logoStorageKey: "merchants/merch-456/storefronts/sf-123/logo/l1.png",
      logoUrl: "https://cdn.example.com/logo.png",
      bannerStorageKey: null,
      bannerUrl: null,
      status: "ACTIVE",
      createdAt: "2026-09-01T00:00:00Z",
      updatedAt: "2026-09-02T00:00:00Z",
    };

    const result = toStorefrontFormValue(storefront);

    expect(result).toEqual({
      name: "Flagship Outlet",
      slug: "flagship-outlet",
      bio: "Urban streetwear",
      logo: [
        {
          id: "sf-123-logo",
          url: "https://cdn.example.com/logo.png",
          storageKey: "merchants/merch-456/storefronts/sf-123/logo/l1.png",
          contentType: "image/*",
          rank: 0,
          status: "done",
        },
      ],
      banner: [],
    });
  });
});
