import { useCallback, useState } from "react";
import type { Pageable } from "@khinemyaezin/seller-api";
import type { StaffRolesFilterForm } from "@/features/staff/types";

export type StaffRolesFilterFormValue = StaffRolesFilterForm & Pageable;

export const DEFAULT_ROLES_PAGE_SIZE = 20;

const DEFAULT_FILTER: StaffRolesFilterFormValue = {
  page: 0,
  size: DEFAULT_ROLES_PAGE_SIZE,
};

export type StaffRolesSearchCriteria = StaffRolesFilterForm &
  Pick<StaffRolesFilterFormValue, "size">;

export function useStaffRolesFilter(initial?: Partial<StaffRolesFilterFormValue>) {
  const [filter, setFilter] = useState<StaffRolesFilterFormValue>({
    ...DEFAULT_FILTER,
    ...initial,
  });

  const updateCriteria = useCallback((criteria: StaffRolesSearchCriteria) => {
    setFilter((prev) => ({ ...prev, ...criteria, page: 0 }));
  }, []);

  const updatePage = useCallback((page: number) => {
    setFilter((prev) => ({ ...prev, page }));
  }, []);

  return { filter, updateCriteria, updatePage } as const;
}
