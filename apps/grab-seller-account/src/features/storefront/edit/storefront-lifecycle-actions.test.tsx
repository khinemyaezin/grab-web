import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { StorefrontLifecycleActions } from "./storefront-lifecycle-actions";

const mockActivateMutate = vi.fn();
const mockReactivateMutate = vi.fn();
const mockSuspendMutate = vi.fn();
const mockCloseMutate = vi.fn();

vi.mock("@/features/storefront/api/use-storefronts", () => ({
  useActivateStorefrontMutation: () => ({
    mutateAsync: mockActivateMutate,
    isPending: false,
  }),
  useReactivateStorefrontMutation: () => ({
    mutateAsync: mockReactivateMutate,
    isPending: false,
  }),
  useSuspendStorefrontMutation: () => ({
    mutateAsync: mockSuspendMutate,
    isPending: false,
  }),
  useCloseStorefrontMutation: () => ({
    mutateAsync: mockCloseMutate,
    isPending: false,
  }),
}));

describe("StorefrontLifecycleActions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders null when no action links are present", () => {
    const { container } = render(<StorefrontLifecycleActions />);
    expect(container.firstChild).toBeNull();
  });

  it("renders only actions present in links", async () => {
    render(
      <StorefrontLifecycleActions
        links={{
          "suspend-storefront": { href: "/api/v1/merchants/m-1/storefronts/sf-1/suspend" },
          "close-storefront": { href: "/api/v1/merchants/m-1/storefronts/sf-1/close" },
        }}
      />,
    );

    fireEvent.pointerDown(screen.getByRole("button", { name: /storefront actions/i }), {
      pointerType: "mouse",
    });

    expect(await screen.findByRole("menuitem", { name: /^suspend$/i })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: /^close$/i })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: /activate/i })).not.toBeInTheDocument();
  });

  it("blocks blank reason on suspend and submits trimmed reason when valid", async () => {
    mockSuspendMutate.mockResolvedValue({});
    const onLifecycleEvent = vi.fn();
    render(
      <StorefrontLifecycleActions
        links={{
          "suspend-storefront": { href: "/api/v1/merchants/m-1/storefronts/sf-1/suspend" },
        }}
        onLifecycleEvent={onLifecycleEvent}
      />,
    );

    fireEvent.pointerDown(screen.getByRole("button", { name: /storefront actions/i }), {
      pointerType: "mouse",
    });
    fireEvent.click(await screen.findByRole("menuitem", { name: /^suspend$/i }));
    const dialogConfirm = screen.getByRole("button", { name: /^suspend$/i });
    fireEvent.click(dialogConfirm);
    expect(await screen.findByText("Reason is required")).toBeInTheDocument();
    expect(mockSuspendMutate).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Reason"), { target: { value: "  Holiday break  " } });
    fireEvent.click(dialogConfirm);

    expect(mockSuspendMutate).toHaveBeenCalledWith({
      link: { href: "/api/v1/merchants/m-1/storefronts/sf-1/suspend" },
      request: { reason: "Holiday break" },
    });
  });

  it("shows permanent warning on close dialog", async () => {
    render(
      <StorefrontLifecycleActions
        links={{
          "close-storefront": { href: "/api/v1/merchants/m-1/storefronts/sf-1/close" },
        }}
      />,
    );

    fireEvent.pointerDown(screen.getByRole("button", { name: /storefront actions/i }), {
      pointerType: "mouse",
    });
    fireEvent.click(await screen.findByRole("menuitem", { name: /^close$/i }));
    expect(await screen.findByText(/permanent and irreversible/i)).toBeInTheDocument();
  });
});
