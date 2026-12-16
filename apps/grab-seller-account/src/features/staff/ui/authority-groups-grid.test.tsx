import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { AuthorityGroup } from "@/features/staff/types";
import { AuthorityGroupsGrid } from "./authority-groups-grid";

const groups: AuthorityGroup[] = [
  {
    moduleKey: "catalog",
    items: [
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
    ],
  },
];

describe("AuthorityGroupsGrid", () => {
  it("renders grouped authorities and notifies on toggle", () => {
    const onToggle = vi.fn();

    render(
      <AuthorityGroupsGrid
        groups={groups}
        selectedCodes={["PRODUCT_READ"]}
        idPrefix="role"
        showDescriptions
        onToggle={onToggle}
      />,
    );

    expect(screen.getByText("catalog")).toBeInTheDocument();
    expect(screen.getByText("View catalog listings")).toBeInTheDocument();

    const readCheckbox = screen.getByRole("checkbox", { name: /Read products/i });
    const writeCheckbox = screen.getByRole("checkbox", { name: /Edit products/i });

    expect(readCheckbox).toHaveAttribute("aria-checked", "true");
    expect(writeCheckbox).toHaveAttribute("aria-checked", "false");

    fireEvent.click(writeCheckbox);
    expect(onToggle).toHaveBeenCalledWith("PRODUCT_WRITE", true);
  });
});
