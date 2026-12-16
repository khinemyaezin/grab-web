import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { AuthorityOptionItem } from "@/features/staff/types";
import { CreateRoleDialog } from "./create-role-dialog";

const authorities: AuthorityOptionItem[] = [
  {
    code: "PRODUCT_READ",
    moduleKey: "catalog",
    name: "Read products",
    description: "View product catalog",
  },
];

describe("CreateRoleDialog", () => {
  it("auto-generates role code, requires at least one permission, and submits valid payload", async () => {
    const onCreateRole = vi.fn().mockResolvedValue(undefined);
    const onOpenChange = vi.fn();

    render(
      <CreateRoleDialog
        open
        onOpenChange={onOpenChange}
        authorities={authorities}
        isSubmitting={false}
        onCreateRole={onCreateRole}
      />,
    );

    const nameInput = screen.getByLabelText("Role name");
    const codeInput = screen.getByLabelText("Role code");

    fireEvent.change(nameInput, { target: { value: "Catalog Manager" } });
    await waitFor(() => {
      expect(codeInput).toHaveValue("CATALOG_MANAGER");
    });

    fireEvent.submit(nameInput.closest("form")!);
    await waitFor(() => {
      expect(screen.getByText("Select at least one permission")).toBeInTheDocument();
    });
    expect(onCreateRole).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("checkbox", { name: /Read products/i }));
    fireEvent.submit(nameInput.closest("form")!);

    await waitFor(() => {
      expect(onCreateRole).toHaveBeenCalledWith({
        code: "CATALOG_MANAGER",
        name: "Catalog Manager",
        description: undefined,
        authorityCodes: ["PRODUCT_READ"],
      });
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });
});
