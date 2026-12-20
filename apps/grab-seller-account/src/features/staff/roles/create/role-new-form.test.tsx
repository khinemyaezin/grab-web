import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApiError } from "@khinemyaezin/seller-api";
import { PlatformProvider } from "@khinemyaezin/seller-ui";
import type { PlatformApiClient, SellerPlatform } from "@khinemyaezin/seller-contracts";
import type { AuthorityOptionItem } from "@/features/staff/types";
import { RoleNewForm } from "./role-new-form";

let latestContextBarOptions: {
  dirty: boolean;
  onSave: () => Promise<void>;
  onDiscard: () => void;
} | null = null;

vi.mock("@khinemyaezin/seller-ui", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@khinemyaezin/seller-ui")>();
  return {
    ...actual,
    useContextBar: (options: {
      dirty: boolean;
      onSave: () => Promise<void>;
      onDiscard: () => void;
    }) => {
      latestContextBarOptions = options;
    },
  };
});

const mockFollowLink = vi.fn();
const mockApi = {
  followLink: mockFollowLink,
  request: vi.fn(),
  withConfig: vi.fn(),
} as unknown as PlatformApiClient;

const mockPlatform = {
  api: mockApi,
  events: {
    emit: vi.fn(),
    subscribe: vi.fn(() => vi.fn()),
    setState: vi.fn(),
  },
} as unknown as SellerPlatform;

const authorities: AuthorityOptionItem[] = [
  {
    code: "PRODUCT_READ",
    moduleKey: "catalog",
    name: "Read products",
    description: "View product catalog",
  },
];

const createRoleLink = { href: "/api/v1/merchants/mer-1/roles" };

function renderWithProviders(ui: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <PlatformProvider platform={mockPlatform}>
      <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
    </PlatformProvider>,
  );
}

describe("RoleNewForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    latestContextBarOptions = null;
  });

  it("auto-generates role code, validates via ContextBar onSave, and submits valid payload", async () => {
    mockFollowLink.mockResolvedValue({
      code: "CATALOG_MANAGER",
      name: "Catalog Manager",
      description: null,
      kind: "CUSTOM",
      active: true,
      assignable: true,
      authorities: ["PRODUCT_READ"],
    });
    const onLifecycleEvent = vi.fn();

    renderWithProviders(
      <RoleNewForm
        merchantId="mer-1"
        createRoleLink={createRoleLink}
        authorities={authorities}
        onLifecycleEvent={onLifecycleEvent}
      />,
    );

    const nameInput = screen.getByLabelText("Role name");
    const codeInput = screen.getByLabelText("Role code");

    fireEvent.change(nameInput, { target: { value: "Catalog Manager" } });
    await waitFor(() => {
      expect(codeInput).toHaveValue("CATALOG_MANAGER");
      expect(latestContextBarOptions?.dirty).toBe(true);
    });

    let saveError: unknown;
    await act(async () => {
      try {
        await latestContextBarOptions!.onSave();
      } catch (error) {
        saveError = error;
      }
    });
    expect(saveError).toBeInstanceOf(Error);
    expect((saveError as Error).message).toBe("Form validation failed");

    await waitFor(() => {
      expect(screen.getByText("Select at least one permission")).toBeInTheDocument();
    });
    expect(mockFollowLink).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("checkbox", { name: /Read products/i }));
    await act(async () => {
      await latestContextBarOptions!.onSave();
    });

    await waitFor(() => {
      expect(mockFollowLink).toHaveBeenCalledWith(createRoleLink, "POST", {
        code: "CATALOG_MANAGER",
        name: "Catalog Manager",
        description: undefined,
        authorityCodes: ["PRODUCT_READ"],
      });
      expect(onLifecycleEvent).toHaveBeenCalledWith({
        type: "roleCreated",
        roleCode: "CATALOG_MANAGER",
        roleName: "Catalog Manager",
      });
    });
  });

  it("surfaces API error on role code field and emits roleCreateFailed", async () => {
    mockFollowLink.mockRejectedValue(
      new ApiError(409, "Conflict", { detail: "Role code already exists" }),
    );
    const onLifecycleEvent = vi.fn();

    renderWithProviders(
      <RoleNewForm
        merchantId="mer-1"
        createRoleLink={createRoleLink}
        authorities={authorities}
        onLifecycleEvent={onLifecycleEvent}
      />,
    );

    const nameInput = screen.getByLabelText("Role name");
    fireEvent.change(nameInput, { target: { value: "Catalog Manager" } });
    fireEvent.click(screen.getByRole("checkbox", { name: /Read products/i }));
    fireEvent.submit(nameInput.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("API Error: 409 Conflict")).toBeInTheDocument();
      expect(onLifecycleEvent).toHaveBeenCalledWith({
        type: "roleCreateFailed",
        message: "API Error: 409 Conflict",
      });
    });
  });
});
