import { useCategoryLeaveSearch } from "@/features/products/api/use-categories";
import { useCatalogLink } from "@/features/products/api/use-root";
import { Category } from "@/features/products/types";
import { MagicSearch, DisplayItem } from "@khinemyaezin/seller-ui/components/magic-search";
import { Input } from "@khinemyaezin/seller-ui/components/input";
import { SearchIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { ComponentPropsWithoutRef } from "react";

export type CategoryPickerProps = {
  onChange: (category: Category) => void;
  value: string;
  c2cOnly?: boolean;
  allowEmptySearch?: boolean;
};

export default function CategorySearch({
  value,
  onChange,
  c2cOnly = false,
  allowEmptySearch = false,
  ...inputProps
}: ComponentPropsWithoutRef<typeof Input> & CategoryPickerProps) {
  const link = useCatalogLink("searchCategoryLeaves");
  const [query, setQuery] = useState<string>(value);
  const { data, isLoading } = useCategoryLeaveSearch(link, query, {
    c2cOnly,
    allowEmptySearch,
  });

  const rawLeaves = data?._embedded?.categoryResponseList ?? data?.leaves ?? [];
  const leaves = rawLeaves.filter(
    (leaf) =>
      leaf.active !== false &&
      leaf.listingAllowed !== false &&
      (!c2cOnly || (leaf.listingRestriction ?? "OPEN") === "OPEN"),
  );
  const items: DisplayItem[] = leaves.map((leaf) => ({
    id: leaf.id,
    name: leaf.name,
  }));

  useEffect(() => setQuery(value), [value]);

  return (
    <MagicSearch
      items={items}
      onQueryChange={setQuery}
      onQueryClear={() => {
        onChange({ id: "", name: "" });
      }}
      onSelect={(item) => onChange({ id: item.id, name: item.name })}
      isLoading={isLoading}
      initialQuery={value}
      renderInput={(props) => (
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            {...inputProps}
            {...props}
            type="text"
            placeholder={c2cOnly ? "Search eligible category" : "Search category"}
            id={inputProps.id ?? "category-search"}
            className="pl-9"
          />
        </div>
      )}
    />
  );
}
