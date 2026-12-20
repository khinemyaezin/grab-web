import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StaffRolesFilter } from "./staff-roles-filter";

describe("StaffRolesFilter", () => {
  it("renders search input and forwards trimmed name changes with default page size", async () => {
    const onChange = vi.fn();

    render(<StaffRolesFilter onChange={onChange} />);

    const searchInput = screen.getByPlaceholderText("Search roles...");
    fireEvent.change(searchInput, { target: { value: "  catalog  " } });

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith({
        name: "catalog",
        size: 20,
      });
    });

    fireEvent.change(searchInput, { target: { value: "   " } });

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith({
        name: undefined,
        size: 20,
      });
    });
  });
});
