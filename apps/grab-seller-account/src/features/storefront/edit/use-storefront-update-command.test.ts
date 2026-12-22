import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import type { HateoasLink } from "@khinemyaezin/seller-api";
import { useUpdateStorefrontCommand } from "./use-storefront-update-command";

const mockMutateAsync = vi.fn();
const mockReset = vi.fn();

vi.mock("@/features/storefront/api/use-storefronts", () => ({
  useUpdateStorefrontMutation: () => ({
    mutateAsync: mockMutateAsync,
    reset: mockReset,
    isPending: false,
    isSuccess: false,
  }),
}));

const mockLink: HateoasLink = { href: "/api/v1/merchants/m-1/storefronts/sf-1" };

describe("useUpdateStorefrontCommand", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("executes update mutation with link and payload", async () => {
    const response = { storefrontId: "sf-1", name: "Store", slug: "store", status: "ACTIVE" };
    mockMutateAsync.mockResolvedValue(response);

    const { result } = renderHook(() => useUpdateStorefrontCommand({ link: mockLink }));
    const payload = {
      name: "Store",
      slug: "store",
      bio: null,
      logoStorageKey: null,
      bannerStorageKey: null,
    };

    const output = await result.current.execute(payload);

    expect(mockMutateAsync).toHaveBeenCalledWith({ link: mockLink, request: payload });
    expect(output).toEqual(response);
  });

  it("throws when update link is missing", async () => {
    const { result } = renderHook(() => useUpdateStorefrontCommand({ link: undefined }));

    await expect(
      result.current.execute({
        name: "Store",
        slug: "store",
        bio: null,
        logoStorageKey: null,
        bannerStorageKey: null,
      }),
    ).rejects.toThrow("Missing update link");
    expect(mockMutateAsync).not.toHaveBeenCalled();
  });
});
