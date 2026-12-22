import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { ApiError, type HateoasLink } from "@khinemyaezin/seller-api";
import { useStorefrontUpdateSubmit } from "./use-storefront-update-submit";

const mockExecute = vi.fn();
const mockStageStorefrontMedia = vi.fn();
const mockGetValues = vi.fn();
const mockSetValue = vi.fn();
const mockSetError = vi.fn();

vi.mock("react-hook-form", () => ({
  useFormContext: () => ({
    getValues: mockGetValues,
    setValue: mockSetValue,
    setError: mockSetError,
  }),
}));

vi.mock("@khinemyaezin/seller-ui", () => ({
  useApi: () => ({}),
}));

vi.mock("@/features/storefront/api/storefront-media", () => ({
  stageStorefrontMedia: (...args: unknown[]) => mockStageStorefrontMedia(...args),
}));

vi.mock("./use-storefront-update-command", () => ({
  useUpdateStorefrontCommand: () => ({
    execute: mockExecute,
    reset: vi.fn(),
    isPending: false,
    isSuccess: false,
    link: undefined,
  }),
}));

const mockUpdateLink: HateoasLink = { href: "/api/v1/merchants/m-1/storefronts/sf-123" };
const mockUploadLink: HateoasLink = {
  href: "/api/v1/merchants/m-1/storefronts/sf-123/media/uploads",
};

describe("useStorefrontUpdateSubmit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("submits branding update payload and emits updated event on success", async () => {
    mockGetValues.mockReturnValue({
      name: " Updated Store ",
      slug: " updated-store ",
      bio: " Handcrafted goods ",
      logo: [],
      banner: [],
    });
    mockExecute.mockResolvedValue({});

    const onLifecycleEvent = vi.fn();
    const { result } = renderHook(() =>
      useStorefrontUpdateSubmit({ updateLink: mockUpdateLink, onLifecycleEvent }),
    );

    await result.current.submit();

    expect(mockStageStorefrontMedia).not.toHaveBeenCalled();
    expect(mockExecute).toHaveBeenCalledWith({
      name: "Updated Store",
      slug: "updated-store",
      bio: "Handcrafted goods",
      logoStorageKey: null,
      bannerStorageKey: null,
    });
    expect(onLifecycleEvent).toHaveBeenCalledWith({ type: "updated" });
  });

  it("stages pending logo via workflow chain before calling the command", async () => {
    const file = new File(["img"], "logo.png", { type: "image/png" });
    mockGetValues.mockImplementation((field?: string) => {
      const form = {
        name: "Updated Store",
        slug: "updated-store",
        bio: "",
        logo: [{ id: "logo-1", file, contentType: "image/png", rank: 0, status: "idle" }],
        banner: [],
      };
      return field ? form[field as keyof typeof form] : form;
    });
    mockStageStorefrontMedia.mockImplementation(async ({ onItemStatus, onStaged }) => {
      onItemStatus?.("logo-1", "uploading");
      onStaged?.("logo-1", "storefronts/sf-123/logo.png");
      return "storefronts/sf-123/logo.png";
    });
    mockExecute.mockResolvedValue({});

    const onLifecycleEvent = vi.fn();
    const { result } = renderHook(() =>
      useStorefrontUpdateSubmit({
        updateLink: mockUpdateLink,
        mediaUploadLink: mockUploadLink,
        onLifecycleEvent,
      }),
    );

    await result.current.submit();

    expect(mockStageStorefrontMedia).toHaveBeenCalledWith(
      expect.objectContaining({
        mediaType: "LOGO",
        uploadLink: mockUploadLink,
      }),
    );
    expect(mockSetValue).toHaveBeenCalledWith("logo", [
      expect.objectContaining({
        id: "logo-1",
        storageKey: "storefronts/sf-123/logo.png",
        file: undefined,
        status: "done",
      }),
    ]);
    expect(mockExecute).toHaveBeenCalledWith(
      expect.objectContaining({ logoStorageKey: "storefronts/sf-123/logo.png" }),
    );
    expect(onLifecycleEvent).toHaveBeenCalledWith({ type: "updated" });
  });

  it("aborts workflow chain when media upload link is missing for pending files", async () => {
    const file = new File(["img"], "logo.png", { type: "image/png" });
    mockGetValues.mockReturnValue({
      name: "Updated Store",
      slug: "updated-store",
      bio: "",
      logo: [{ id: "logo-1", file, contentType: "image/png", rank: 0, status: "idle" }],
      banner: [],
    });

    const onLifecycleEvent = vi.fn();
    const { result } = renderHook(() =>
      useStorefrontUpdateSubmit({ updateLink: mockUpdateLink, onLifecycleEvent }),
    );

    await expect(result.current.submit()).rejects.toThrow(
      "Media upload permission is not available",
    );
    expect(mockExecute).not.toHaveBeenCalled();
    expect(onLifecycleEvent).toHaveBeenCalledWith({
      type: "updateFailed",
      message: "Failed to update storefront",
    });
  });

  it("does not mutate if updateLink is not provided", async () => {
    const onLifecycleEvent = vi.fn();
    const { result } = renderHook(() =>
      useStorefrontUpdateSubmit({ updateLink: undefined, onLifecycleEvent }),
    );

    await result.current.submit();

    expect(mockExecute).not.toHaveBeenCalled();
    expect(onLifecycleEvent).not.toHaveBeenCalled();
  });

  it("maps slug conflict errors onto the slug field and emits updateFailed", async () => {
    mockGetValues.mockReturnValue({
      name: "Updated Store",
      slug: "taken-slug",
      bio: "",
      logo: [],
      banner: [],
    });
    const error = new ApiError(409, "Conflict", {
      code: "mer.domain.storefront.slug_duplicate",
      detail: "Storefront slug is already used",
    });
    mockExecute.mockRejectedValue(error);

    const onLifecycleEvent = vi.fn();
    const { result } = renderHook(() =>
      useStorefrontUpdateSubmit({ updateLink: mockUpdateLink, onLifecycleEvent }),
    );

    await expect(result.current.submit()).rejects.toThrow();

    expect(mockSetError).toHaveBeenCalledWith("slug", {
      type: "server",
      message: "Storefront slug is already used",
    });
    expect(onLifecycleEvent).toHaveBeenCalledWith({
      type: "updateFailed",
      message: "Storefront slug is already used",
    });
  });
});
