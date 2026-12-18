import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { AuthorityOptionItem } from "@/features/staff/types";
import { AuthorityPermissionsTable } from "./authority-permissions-table";

const authorities: AuthorityOptionItem[] = [
  {
    code: "ORDER_READ",
    moduleKey: "order",
    name: "View orders",
    description: "Inspect store orders",
  },
  {
    code: "PRODUCT_READ",
    moduleKey: "catalog",
    name: "Read products",
    description: "View catalog listings",
  },
  {
    code: "PRODUCT_WRITE",
    moduleKey: "catalog",
    name: "Edit products",
    description: "Create and update products",
  },
];

describe("AuthorityPermissionsTable", () => {
  it("renders empty state when no authorities exist", () => {
    render(
      <AuthorityPermissionsTable
        authorities={[]}
        selectedCodes={[]}
        idPrefix="role"
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByText("No assignable permissions found.")).toBeInTheDocument();
  });

  it("sorts permissions by module and name, shows descriptions, and toggles individual items", () => {
    const onChange = vi.fn();

    render(
      <AuthorityPermissionsTable
        authorities={authorities}
        selectedCodes={["PRODUCT_READ"]}
        idPrefix="role"
        showDescriptions
        onChange={onChange}
      />,
    );

    expect(screen.getByText("View catalog listings")).toBeInTheDocument();
    expect(screen.getByText("Create and update products")).toBeInTheDocument();
    expect(screen.getByText("Inspect store orders")).toBeInTheDocument();

    const rowCheckboxes = screen
      .getAllByRole("checkbox")
      .filter((box) => box.id !== "role-select-all");
    expect(rowCheckboxes.map((box) => box.id)).toEqual([
      "role-PRODUCT_WRITE",
      "role-PRODUCT_READ",
      "role-ORDER_READ",
    ]);

    const readCheckbox = screen.getByRole("checkbox", { name: /Read products/i });
    const writeCheckbox = screen.getByRole("checkbox", { name: /Edit products/i });

    expect(readCheckbox).toHaveAttribute("aria-checked", "true");
    expect(writeCheckbox).toHaveAttribute("aria-checked", "false");

    fireEvent.click(writeCheckbox);
    expect(onChange).toHaveBeenCalledWith(["PRODUCT_READ", "PRODUCT_WRITE"]);
  });

  it("supports select all across unchecked, indeterminate, and all-selected states", () => {
    const onChange = vi.fn();

    const { rerender } = render(
      <AuthorityPermissionsTable
        authorities={authorities}
        selectedCodes={[]}
        idPrefix="role"
        onChange={onChange}
      />,
    );

    const selectAll = screen.getByRole("checkbox", { name: "Select all permissions" });
    expect(selectAll).toHaveAttribute("aria-checked", "false");

    fireEvent.click(selectAll);
    expect(onChange).toHaveBeenLastCalledWith(["PRODUCT_WRITE", "PRODUCT_READ", "ORDER_READ"]);

    rerender(
      <AuthorityPermissionsTable
        authorities={authorities}
        selectedCodes={["PRODUCT_READ"]}
        idPrefix="role"
        onChange={onChange}
      />,
    );
    expect(selectAll).toHaveAttribute("aria-checked", "mixed");

    fireEvent.click(selectAll);
    expect(onChange).toHaveBeenLastCalledWith(["PRODUCT_READ", "PRODUCT_WRITE", "ORDER_READ"]);

    rerender(
      <AuthorityPermissionsTable
        authorities={authorities}
        selectedCodes={["PRODUCT_READ", "PRODUCT_WRITE", "ORDER_READ"]}
        idPrefix="role"
        onChange={onChange}
      />,
    );
    expect(selectAll).toHaveAttribute("aria-checked", "true");

    fireEvent.click(selectAll);
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("respects isOptionDisabled when toggling select all", () => {
    const onChange = vi.fn();
    // PRODUCT_READ cannot be revoked (checked & disabled); PRODUCT_WRITE and ORDER_READ can be toggled.
    const isOptionDisabled = (code: string, checked: boolean) =>
      code === "PRODUCT_READ" && checked;

    render(
      <AuthorityPermissionsTable
        authorities={authorities}
        selectedCodes={["PRODUCT_READ", "PRODUCT_WRITE", "ORDER_READ"]}
        idPrefix="role"
        isOptionDisabled={isOptionDisabled}
        onChange={onChange}
      />,
    );

    const selectAll = screen.getByRole("checkbox", { name: "Select all permissions" });
    expect(selectAll).not.toBeDisabled();

    fireEvent.click(selectAll);
    expect(onChange).toHaveBeenCalledWith(["PRODUCT_READ"]);
  });
});
