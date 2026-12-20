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
    const submitButton = screen.getByRole("button", { name: "Send invitation" });
    fireEvent.change(emailInput, { target: { value: "invalid-email" } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText("Enter a valid email address")).toBeInTheDocument();
      expect(emailInput).toHaveAttribute("aria-invalid", "true");
    });
    expect(onInvite).not.toHaveBeenCalled();

    fireEvent.change(emailInput, { target: { value: "staff@company.com" } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(onInvite).toHaveBeenCalledWith({
        email: "staff@company.com",
        role: "CATALOG_EDITOR",
      });
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  it("requires selecting a role when no assignable roles are provided", async () => {
    const onInvite = vi.fn().mockResolvedValue(undefined);

    render(
      <InviteStaffDialog
        open
        onOpenChange={vi.fn()}
        roles={[]}
        isSubmitting={false}
        onInvite={onInvite}
      />,
    );

    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "staff@company.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send invitation" }));

    await waitFor(() => {
      expect(screen.getByText("Select a store role")).toBeInTheDocument();
    });
    expect(onInvite).not.toHaveBeenCalled();
  });
});
