import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApiError, SellerApiLinks } from "@khinemyaezin/seller-api";
import { PlatformProvider } from "@khinemyaezin/seller-ui";
import type { PlatformApiClient, SellerPlatform } from "@khinemyaezin/seller-contracts";
import type { AuthorityOptionItem, MerchantRoleItem } from "@/features/staff/types";
import { RoleEditForm } from "./role-edit-form";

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
  {
    code: "PRODUCT_WRITE",
    moduleKey: "catalog",
    name: "Write products",
    description: "Edit product catalog",
  },
];

const customRole: MerchantRoleItem = {
  code: "CATALOG_EDITOR",
  name: "Catalog Editor",
  description: "Manage products",
  kind: "CUSTOM",
  active: true,
  assignable: true,
  authorities: ["PRODUCT_READ"],
  _links: {
    [SellerApiLinks.merchantRole.updateRole]: {
      href: "/api/v1/merchants/mer-1/roles/CATALOG_EDITOR",
    },
  },
};

const systemRole: MerchantRoleItem = {
  code: "MERCHANT_ADMIN",
  name: "Merchant Admin",
  description: "Full store administration permissions",
  kind: "SYSTEM",
  active: true,
  assignable: true,
  authorities: ["PRODUCT_READ", "PRODUCT_WRITE"],
};

function renderWithProviders(ui: ReactNode, queryClient?: QueryClient) {
  const client =
    queryClient ??
    new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });

  return {
    queryClient: client,
    ...render(
      <PlatformProvider platform={mockPlatform}>
        <QueryClientProvider client={client}>{ui}</QueryClientProvider>
      </PlatformProvider>,
    ),
  };
}

describe("RoleEditForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    latestContextBarOptions = null;
  });

  it("renders read-only fields and badges for system roles with dirty=false", () => {
    renderWithProviders(
      <RoleEditForm merchantId="mer-1" role={systemRole} authorities={authorities} />,
    );

    expect(screen.getByLabelText("Role name")).toBeDisabled();
    expect(screen.getByRole("switch", { name: /Active/i })).toBeDisabled();
    expect(screen.getByText("PRODUCT_READ")).toBeInTheDocument();
    expect(screen.getByText("PRODUCT_WRITE")).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(latestContextBarOptions?.dirty).toBe(false);
  });

  it("tracks dirty state and submits batch role updates via ContextBar onSave", async () => {
    mockFollowLink.mockResolvedValue({
      ...customRole,
      name: "Catalog Manager",
      description: "Updated summary",
      active: false,
      authorities: ["PRODUCT_READ", "PRODUCT_WRITE"],
    });
    const onLifecycleEvent = vi.fn();

    renderWithProviders(
      <RoleEditForm
        merchantId="mer-1"
        role={customRole}
        authorities={authorities}
        onLifecycleEvent={onLifecycleEvent}
      />,
    );

    expect(latestContextBarOptions?.dirty).toBe(false);
    expect(screen.getByLabelText("Role code")).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Role name"), {
      target: { value: "Catalog Manager" },
    });
    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "Updated summary" },
    });
    fireEvent.click(screen.getByRole("switch", { name: /Active/i }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Write products/i }));

    await waitFor(() => {
      expect(latestContextBarOptions?.dirty).toBe(true);
    });

    await act(async () => {
      await latestContextBarOptions!.onSave();
    });

    await waitFor(() => {
      expect(mockFollowLink).toHaveBeenCalledWith(
        { href: "/api/v1/merchants/mer-1/roles/CATALOG_EDITOR" },
        "PUT",
        {
          name: "Catalog Manager",
          description: "Updated summary",
          active: false,
          authorityCodes: ["PRODUCT_READ", "PRODUCT_WRITE"],
        },
      );
      expect(onLifecycleEvent).toHaveBeenCalledWith({
        type: "roleUpdated",
        roleName: "Catalog Manager",
      });
    });
  });

  it("restores initial values and clears dirty state on ContextBar onDiscard", async () => {
    renderWithProviders(
      <RoleEditForm merchantId="mer-1" role={customRole} authorities={authorities} />,
    );

    const nameInput = screen.getByLabelText("Role name");
    const activeSwitch = screen.getByRole("switch", { name: /Active/i });
    const writeCheckbox = screen.getByRole("checkbox", { name: /Write products/i });

    fireEvent.change(nameInput, { target: { value: "Renamed Role" } });
    fireEvent.click(activeSwitch);
    fireEvent.click(writeCheckbox);

    await waitFor(() => {
      expect(nameInput).toHaveValue("Renamed Role");
      expect(activeSwitch).toHaveAttribute("aria-checked", "false");
      expect(writeCheckbox).toHaveAttribute("aria-checked", "true");
      expect(latestContextBarOptions?.dirty).toBe(true);
    });

    act(() => {
      latestContextBarOptions!.onDiscard();
    });

    await waitFor(() => {
      expect(nameInput).toHaveValue("Catalog Editor");
      expect(activeSwitch).toHaveAttribute("aria-checked", "true");
      expect(writeCheckbox).toHaveAttribute("aria-checked", "false");
      expect(latestContextBarOptions?.dirty).toBe(false);
    });
  });

  it("preserves unsaved edits when role prop refetches with identical server state", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });

    const { rerender } = renderWithProviders(
      <RoleEditForm merchantId="mer-1" role={customRole} authorities={authorities} />,
      queryClient,
    );

    const writeCheckbox = screen.getByRole("checkbox", { name: /Write products/i });
    fireEvent.click(writeCheckbox);

    await waitFor(() => {
      expect(writeCheckbox).toHaveAttribute("aria-checked", "true");
    });

    const refetchedRole: MerchantRoleItem = {
      ...customRole,
      authorities: ["PRODUCT_READ"],
    };

    rerender(
      <PlatformProvider platform={mockPlatform}>
        <QueryClientProvider client={queryClient}>
          <RoleEditForm merchantId="mer-1" role={refetchedRole} authorities={authorities} />
        </QueryClientProvider>
      </PlatformProvider>,
    );

    expect(writeCheckbox).toHaveAttribute("aria-checked", "true");
    expect(latestContextBarOptions?.dirty).toBe(true);
  });

  it("renders read-only controls when updateRole link is absent on a custom role", () => {
    const readOnlyCustomRole: MerchantRoleItem = {
      ...customRole,
      _links: {},
    };

    renderWithProviders(
      <RoleEditForm merchantId="mer-1" role={readOnlyCustomRole} authorities={authorities} />,
    );

    expect(screen.getByLabelText("Role name")).toBeDisabled();
    expect(screen.getByRole("switch", { name: /Active/i })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: /Read products/i })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: /Write products/i })).toBeDisabled();
  });

  it("surfaces API error alert and emits roleUpdateFailed on save failure", async () => {
    mockFollowLink.mockRejectedValueOnce(
      new ApiError(403, "Forbidden", { detail: "Cannot update role" }),
    );
    const onLifecycleEvent = vi.fn();

    renderWithProviders(
      <RoleEditForm
        merchantId="mer-1"
        role={customRole}
        authorities={authorities}
        onLifecycleEvent={onLifecycleEvent}
      />,
    );

    fireEvent.click(screen.getByRole("checkbox", { name: /Write products/i }));

    await act(async () => {
      await expect(latestContextBarOptions!.onSave()).rejects.toThrow();
    });

    await waitFor(() => {
      expect(screen.getByText("API Error: 403 Forbidden")).toBeInTheDocument();
      expect(onLifecycleEvent).toHaveBeenCalledWith({
        type: "roleUpdateFailed",
        message: "API Error: 403 Forbidden",
      });
    });
  });

  it("blocks save with Zod validation error when all permissions are unchecked or name is blank", async () => {
    renderWithProviders(
      <RoleEditForm merchantId="mer-1" role={customRole} authorities={authorities} />,
    );

    fireEvent.change(screen.getByLabelText("Role name"), { target: { value: "   " } });
    fireEvent.click(screen.getByRole("checkbox", { name: /Read products/i }));

    await act(async () => {
      await expect(latestContextBarOptions!.onSave()).rejects.toThrow("Form validation failed");
    });

    await waitFor(() => {
      expect(screen.getByText("Role name is required")).toBeInTheDocument();
      expect(screen.getByText("Select at least one permission")).toBeInTheDocument();
    });
    expect(mockFollowLink).not.toHaveBeenCalled();
  });
});
