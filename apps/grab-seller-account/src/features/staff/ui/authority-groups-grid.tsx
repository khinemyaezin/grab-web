import { Checkbox } from "@khinemyaezin/seller-ui/components/checkbox";
import { Label } from "@khinemyaezin/seller-ui/components/label";
import type { AuthorityGroup } from "@/features/staff/types";

export type AuthorityGroupsGridProps = {
  groups: AuthorityGroup[];
  selectedCodes: string[];
  idPrefix: string;
  disabled?: boolean;
  showDescriptions?: boolean;
  layout?: "grid" | "stack";
  onToggle: (code: string, checked: boolean) => void;
};

export function AuthorityGroupsGrid({
  groups,
  selectedCodes,
  idPrefix,
  disabled = false,
  showDescriptions = false,
  layout = "grid",
  onToggle,
}: AuthorityGroupsGridProps) {
  const containerClassName = layout === "grid" ? "grid gap-4 sm:grid-cols-2" : "space-y-4";
  const groupClassName =
    layout === "grid" ? "space-y-2 rounded-md border p-3" : "space-y-2";

  return (
    <div className={containerClassName}>
      {groups.map((group) => (
        <div key={group.moduleKey} className={groupClassName}>
          <div className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
            {group.moduleKey}
          </div>
          <div className="space-y-2">
            {group.items.map((item) => {
              const checked = selectedCodes.includes(item.code);
              const checkboxId = `${idPrefix}-${item.code}`;
              return (
                <div
                  key={item.code}
                  className={showDescriptions ? "flex items-start gap-2.5" : "flex items-start gap-2"}
                >
                  <Checkbox
                    id={checkboxId}
                    checked={checked}
                    disabled={disabled}
                    onCheckedChange={(state) => onToggle(item.code, state === true)}
                  />
                  <Label
                    htmlFor={checkboxId}
                    className={
                      showDescriptions
                        ? "flex cursor-pointer flex-col items-start gap-0.5 font-normal"
                        : "cursor-pointer text-sm font-normal leading-tight"
                    }
                  >
                    {showDescriptions ? (
                      <>
                        <span className="text-sm font-medium">{item.name}</span>
                        {item.description && (
                          <span className="text-muted-foreground text-xs">{item.description}</span>
                        )}
                      </>
                    ) : (
                      item.name
                    )}
                  </Label>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
