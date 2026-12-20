import { useMemo } from "react";
import { Badge } from "@khinemyaezin/seller-ui/components/badge";
import { Checkbox } from "@khinemyaezin/seller-ui/components/checkbox";
import { FieldLabel } from "@khinemyaezin/seller-ui/components/field";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@khinemyaezin/seller-ui/components/table";
import type { AuthorityOptionItem } from "@/features/staff/types";

const DEFAULT_MODULE_KEY = "general";

function sortAuthorities(items: AuthorityOptionItem[]): AuthorityOptionItem[] {
  return items.slice().sort((a, b) => {
    const moduleA = a.moduleKey || DEFAULT_MODULE_KEY;
    const moduleB = b.moduleKey || DEFAULT_MODULE_KEY;
    const moduleCompare = moduleA.localeCompare(moduleB);
    if (moduleCompare !== 0) {
      return moduleCompare;
    }
    return a.name.localeCompare(b.name);
  });
}

export type AuthorityPermissionsTableProps = {
  authorities: AuthorityOptionItem[];
  selectedCodes: string[];
  idPrefix: string;
  disabled?: boolean;
  invalid?: boolean;
  isOptionDisabled?: (code: string, checked: boolean) => boolean;
  showDescriptions?: boolean;
  onChange: (selectedCodes: string[]) => void;
};

export function AuthorityPermissionsTable({
  authorities,
  selectedCodes,
  idPrefix,
  disabled = false,
  invalid = false,
  isOptionDisabled,
  showDescriptions = false,
  onChange,
}: AuthorityPermissionsTableProps) {
  const sortedAuthorities = useMemo(() => sortAuthorities(authorities), [authorities]);
  const selectedSet = useMemo(() => new Set(selectedCodes), [selectedCodes]);

  if (sortedAuthorities.length === 0) {
    return (
      <div className="text-muted-foreground p-6 text-center text-sm">
        No assignable permissions found.
      </div>
    );
  }

  const allSelected = sortedAuthorities.every((item) => selectedSet.has(item.code));
  const someSelected = sortedAuthorities.some((item) => selectedSet.has(item.code));
  const headerChecked: boolean | "indeterminate" = allSelected
    ? true
    : someSelected
      ? "indeterminate"
      : false;

  const canToggleAny = allSelected
    ? sortedAuthorities.some(
        (item) => selectedSet.has(item.code) && !isOptionDisabled?.(item.code, true),
      )
    : sortedAuthorities.some(
        (item) => !selectedSet.has(item.code) && !isOptionDisabled?.(item.code, false),
      );
  const headerDisabled = disabled || !canToggleAny;

  const handleToggleAll = (checked: boolean) => {
    if (headerDisabled) {
      return;
    }

    if (checked) {
      const next = new Set(selectedCodes);
      for (const item of sortedAuthorities) {
        if (!next.has(item.code) && !isOptionDisabled?.(item.code, false)) {
          next.add(item.code);
        }
      }
      onChange(Array.from(next));
      return;
    }

    const next = selectedCodes.filter((code) => Boolean(isOptionDisabled?.(code, true)));
    onChange(next);
  };

  const handleToggleItem = (code: string, nextChecked: boolean) => {
    const currentlyChecked = selectedSet.has(code);
    if (disabled || isOptionDisabled?.(code, currentlyChecked)) {
      return;
    }
    const next = nextChecked
      ? Array.from(new Set([...selectedCodes, code]))
      : selectedCodes.filter((entry) => entry !== code);
    onChange(next);
  };

  return (
    <Table className="[&_tr>*:first-child]:pl-(--card-spacing) [&_tr>*:last-child]:pr-(--card-spacing)">
      <TableHeader>
        <TableRow className="bg-muted">
          <TableHead className="w-12">
            <Checkbox
              id={`${idPrefix}-select-all`}
              checked={headerChecked}
              disabled={headerDisabled}
              aria-label="Select all permissions"
              onCheckedChange={(state) => handleToggleAll(state === true)}
            />
          </TableHead>
          <TableHead>Permission</TableHead>
          <TableHead className="text-right">Module</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sortedAuthorities.map((item) => {
          const checked = selectedSet.has(item.code);
          const checkboxId = `${idPrefix}-${item.code}`;
          const itemDisabled = disabled || Boolean(isOptionDisabled?.(item.code, checked));
          const moduleKey = item.moduleKey || DEFAULT_MODULE_KEY;

          return (
            <TableRow key={item.code} data-state={checked ? "selected" : undefined}>
              <TableCell className="w-12">
                <Checkbox
                  id={checkboxId}
                  name={checkboxId}
                  checked={checked}
                  disabled={itemDisabled}
                  aria-invalid={invalid || undefined}
                  onCheckedChange={(state) => handleToggleItem(item.code, state === true)}
                />
              </TableCell>
              <TableCell className="whitespace-normal">
                <FieldLabel htmlFor={checkboxId} className="cursor-pointer font-medium">
                  {item.name}
                </FieldLabel>
                {showDescriptions && item.description && (
                  <p className="text-muted-foreground mt-0.5 text-xs">{item.description}</p>
                )}
              </TableCell>
              <TableCell className="text-right">
                <Badge variant="outline">{moduleKey}</Badge>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
