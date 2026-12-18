import { useCallback } from "react";
import {
  Filter,
  type FilterField,
  type FilterValues,
} from "@khinemyaezin/seller-ui/components/filter";
import {
  DEFAULT_ROLES_PAGE_SIZE,
  type StaffRolesSearchCriteria,
} from "./use-staff-roles-filter";

const PAGE_SIZES = [5, 10, 20];

const FIELDS: FilterField[] = [
  {
    type: "input",
    name: "name",
    label: "",
    placeholder: "Search roles...",
    debounceMs: 300,
    className: "w-full sm:max-w-xs",
  },
  {
    type: "select",
    name: "size",
    label: "",
    placeholder: "Page size",
    options: PAGE_SIZES.map((size) => ({ label: String(size), value: String(size) })),
  },
];

const DEFAULT_VALUES: FilterValues = {
  name: "",
  size: String(DEFAULT_ROLES_PAGE_SIZE),
};

export type StaffRolesFilterProps = {
  onChange: (criteria: StaffRolesSearchCriteria) => void;
};

export function StaffRolesFilter({ onChange }: StaffRolesFilterProps) {
  const handleChange = useCallback(
    (values: FilterValues) => {
      const name = typeof values.name === "string" ? values.name.trim() : "";

      onChange({
        name: name || undefined,
        size: Number(values.size ?? DEFAULT_ROLES_PAGE_SIZE),
      });
    },
    [onChange],
  );

  return (
    <Filter
      fields={FIELDS}
      defaultValues={DEFAULT_VALUES}
      onChange={handleChange}
      className="flex flex-wrap gap-3"
    />
  );
}
