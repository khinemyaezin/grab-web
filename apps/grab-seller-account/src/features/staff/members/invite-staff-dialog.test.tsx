import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { MerchantRoleItem } from "@/features/staff/types";
import { InviteStaffDialog } from "./invite-staff-dialog";

const roles: MerchantRoleItem[] = [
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

describe("InviteStaffDialog", () => {
  it("validates email and submits valid invite payload", async () => {
    const onInvite = vi.fn().mockResolvedValue(undefined);
    const onOpenChange = vi.fn();

    render(
      <InviteStaffDialog
        open
        onOpenChange={onOpenChange}
        roles={roles}
        isSubmitting={false}
        onInvite={onInvite}
      />,
    );

    const emailInput = screen.getByLabelText("Email address");
    fireEvent.change(emailInput, { target: { value: "invalid-email" } });
    fireEvent.submit(emailInput.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("Enter a registered user email address")).toBeInTheDocument();
      expect(emailInput).toHaveAttribute("aria-invalid", "true");
    });
    expect(onInvite).not.toHaveBeenCalled();

    fireEvent.change(emailInput, { target: { value: "staff@company.com" } });
    fireEvent.submit(emailInput.closest("form")!);

    await waitFor(() => {
      expect(onInvite).toHaveBeenCalledWith({
        email: "staff@company.com",
        role: "CATALOG_EDITOR",
      });
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });
});
