import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SellerApiLinks } from "@khinemyaezin/seller-api";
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
    [SellerApiLinks.merchantRole.grantAuthority]: {
      href: "/api/v1/merchants/mer-1/roles/CATALOG_EDITOR/authorities/{authorityCode}",
      templated: true,
    },
    [SellerApiLinks.merchantRole.revokeAuthority]: {
      href: "/api/v1/merchants/mer-1/roles/CATALOG_EDITOR/authorities/{authorityCode}",
      templated: true,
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

describe("RoleEditForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    latestContextBarOptions = null;
  });

  it("renders read-only badges for system roles with dirty=false", () => {
    renderWithProviders(
      <RoleEditForm merchantId="mer-1" role={systemRole} authorities={authorities} />,
    );

    expect(screen.getByText("PRODUCT_READ")).toBeInTheDocument();
    expect(screen.getByText("PRODUCT_WRITE")).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(latestContextBarOptions?.dirty).toBe(false);
  });

  it("tracks dirty state and grants/revokes permission diffs via ContextBar onSave", async () => {
    mockFollowLink.mockResolvedValue(undefined);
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

    fireEvent.click(screen.getByRole("checkbox", { name: /Write products/i }));
    await waitFor(() => {
      expect(latestContextBarOptions?.dirty).toBe(true);
    });

    await act(async () => {
      await latestContextBarOptions!.onSave();
    });

    await waitFor(() => {
      expect(mockFollowLink).toHaveBeenCalledWith(
        {
          href: "/api/v1/merchants/mer-1/roles/CATALOG_EDITOR/authorities/PRODUCT_WRITE",
          templated: true,
        },
        "POST",
      );
      expect(onLifecycleEvent).toHaveBeenCalledWith({
        type: "authorityUpdated",
        roleName: "Catalog Editor",
      });
    });
  });
});
