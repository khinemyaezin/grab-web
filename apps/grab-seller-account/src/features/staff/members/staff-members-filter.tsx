import { useCallback } from "react";
import {
  Filter,
  type FilterField,
  type FilterValues,
} from "@khinemyaezin/seller-ui/components/filter";
import { MEMBER_STATUS, type MemberStatus } from "@/features/staff/types";

export const ALL_MEMBER_STATUS = "ALL" as const;
export type MemberStatusFilter = MemberStatus | typeof ALL_MEMBER_STATUS;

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
      { label: "All", value: ALL_MEMBER_STATUS },
      { label: "Active", value: MEMBER_STATUS.ACTIVE },
      { label: "Invited", value: MEMBER_STATUS.INVITED },
      { label: "Removed", value: MEMBER_STATUS.REMOVED },
    ],
  },
];

export type StaffMembersFilterProps = {
  status: MemberStatusFilter;
  onStatusChange: (status: MemberStatusFilter) => void;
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
        typeof values.status === "string" ? values.status : ALL_MEMBER_STATUS
      ) as MemberStatusFilter;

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
