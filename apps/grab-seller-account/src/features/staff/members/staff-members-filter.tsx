import { useCallback } from "react";
import {
  Filter,
  type FilterField,
  type FilterValues,
} from "@khinemyaezin/seller-ui/components/filter";
import type { MemberStatus } from "@/features/staff/types";

const FIELDS: FilterField[] = [
  {
    type: "input",
    name: "search",
    placeholder: "Filter by email or role...",
    className: "w-full sm:max-w-xs",
  },
  {
    type: "select",
    name: "status",
    placeholder: "Status",
    options: [
      { label: "All", value: "ALL" },
      { label: "Active", value: "ACTIVE" },
      { label: "Invited", value: "INVITED" },
      { label: "Removed", value: "REMOVED" },
    ],
  },
];

export type StaffMembersFilterProps = {
  status: MemberStatus | "ALL";
  onStatusChange: (status: MemberStatus | "ALL") => void;
  search: string;
  onSearchChange: (value: string) => void;
};

export function StaffMembersFilter({
  status,
  onStatusChange,
  search,
  onSearchChange,
}: StaffMembersFilterProps) {
  const handleChange = useCallback(
    (values: FilterValues) => {
      const nextSearch = typeof values.search === "string" ? values.search : "";
      const nextStatus = (
        typeof values.status === "string" ? values.status : "ALL"
      ) as MemberStatus | "ALL";

      if (nextSearch !== search) {
        onSearchChange(nextSearch);
      }
      if (nextStatus !== status) {
        onStatusChange(nextStatus);
      }
    },
    [onSearchChange, onStatusChange, search, status],
  );

  return (
    <Filter
      fields={FIELDS}
      values={{ search, status }}
      onChange={handleChange}
      className="flex flex-col gap-3 sm:flex-row sm:items-center"
    />
  );
}
