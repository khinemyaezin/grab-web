import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StaffMembersFilter } from "./staff-members-filter";

describe("StaffMembersFilter", () => {
  it("renders search input and forwards search value changes", async () => {
    const onSearchChange = vi.fn();
    const onStatusChange = vi.fn();

    render(
      <StaffMembersFilter
        status="ALL"
        onStatusChange={onStatusChange}
        search=""
        onSearchChange={onSearchChange}
      />,
    );

    const searchInput = screen.getByPlaceholderText("Filter by email or role...");
    fireEvent.change(searchInput, { target: { value: "alice" } });

    await waitFor(() => {
      expect(onSearchChange).toHaveBeenCalledWith("alice");
    });
    expect(onStatusChange).not.toHaveBeenCalled();
  });
});
