import { beforeAll, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ApiError } from "@khinemyaezin/seller-api";
import type { MerchantMemberItem, MerchantRoleItem } from "@/features/staff/types";
import { UpdateMemberRoleDialog } from "./update-member-role-dialog";

beforeAll(() => {
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = vi.fn();
  }
});

const roles: MerchantRoleItem[] = [
  {
    code: "MERCHANT_ADMIN",
    name: "Merchant Admin",
    description: null,
    kind: "SYSTEM",
    active: true,
    assignable: true,
    authorities: [],
  },
  {
    code: "CATALOG_EDITOR",
    name: "Catalog Editor",
    description: null,
    kind: "CUSTOM",
    active: true,
    assignable: true,
    authorities: [],
  },
];

const member: MerchantMemberItem = {
  memberId: "mem-1",
  merchantId: "mer-1",
  userId: "usr-1",
  email: "alice@store.test",
  role: "CATALOG_EDITOR",
  status: "ACTIVE",
  invitedBy: "usr-owner",
  invitationExpiresAt: null,
  joinedAt: "2026-12-01T00:00:00Z",
  createdAt: "2026-12-01T00:00:00Z",
  updatedAt: "2026-12-01T00:00:00Z",
  version: 1,
};

describe("UpdateMemberRoleDialog", () => {
  it("disables save when role is unchanged, submits updated role, and closes dialog", async () => {
    const onUpdateRole = vi.fn().mockResolvedValue(undefined);
    const onOpenChange = vi.fn();

    render(
      <UpdateMemberRoleDialog
        open
        onOpenChange={onOpenChange}
        member={member}
        roles={roles}
        isSubmitting={false}
        onUpdateRole={onUpdateRole}
      />,
    );

    expect(screen.getByText(/Choose a store role for alice@store\.test/i)).toBeInTheDocument();
    const saveButton = screen.getByRole("button", { name: "Save role" });
    expect(saveButton).toBeDisabled();

    const trigger = screen.getByRole("combobox", { name: "Store role" });
    fireEvent.click(trigger);

    const adminOption = await screen.findByRole("option", {
      name: "Merchant Admin (MERCHANT_ADMIN)",
    });
    fireEvent.click(adminOption);

    await waitFor(() => {
      expect(saveButton).not.toBeDisabled();
    });

    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(onUpdateRole).toHaveBeenCalledWith({ role: "MERCHANT_ADMIN" });
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  it("surfaces API error inline on the role field when update fails", async () => {
    const onUpdateRole = vi
      .fn()
      .mockRejectedValue(new ApiError(403, "Forbidden", { detail: "Cannot change role" }));
    const onOpenChange = vi.fn();

    render(
      <UpdateMemberRoleDialog
        open
        onOpenChange={onOpenChange}
        member={member}
        roles={roles}
        isSubmitting={false}
        onUpdateRole={onUpdateRole}
      />,
    );

    fireEvent.click(screen.getByRole("combobox", { name: "Store role" }));
    fireEvent.click(
      await screen.findByRole("option", { name: "Merchant Admin (MERCHANT_ADMIN)" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Save role" }));

    await waitFor(() => {
      expect(screen.getByText("API Error: 403 Forbidden")).toBeInTheDocument();
    });
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });
});
