import { Input } from "@khinemyaezin/seller-ui/components/input";
import { Tabs, TabsList, TabsTrigger } from "@khinemyaezin/seller-ui/components/tabs";
import type { MemberStatus } from "@/features/staff/types";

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
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <Tabs value={status} onValueChange={(value) => onStatusChange(value as MemberStatus | "ALL")}>
        <TabsList>
          <TabsTrigger value="ALL">All</TabsTrigger>
          <TabsTrigger value="ACTIVE">Active</TabsTrigger>
          <TabsTrigger value="INVITED">Invited</TabsTrigger>
          <TabsTrigger value="REMOVED">Removed</TabsTrigger>
        </TabsList>
      </Tabs>
      <div className="w-full sm:max-w-xs">
        <Input
          type="search"
          placeholder="Filter by email or role..."
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </div>
    </div>
  );
}
