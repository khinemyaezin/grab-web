import { Checkbox } from "@khinemyaezin/seller-ui/components/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
} from "@khinemyaezin/seller-ui/components/field";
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
  return (
    <>
      {groups.map((group) => (
        <FieldGroup key={group.moduleKey}>
          {group.items.map((item) => {
            const checked = selectedCodes.includes(item.code);
            const checkboxId = `${idPrefix}-${item.code}`;
            return (
              <Field key={item.code} orientation="horizontal">
                <Checkbox
                  id={checkboxId}
                  name={checkboxId}
                  checked={checked}
                  disabled={disabled}
                  onCheckedChange={(state) => onToggle(item.code, state === true)}
                />
                {showDescriptions && item.description ? (
                  <FieldContent>
                    <Label htmlFor={checkboxId} className="cursor-pointer">
                      {item.name}
                    </Label>
                    <FieldDescription>{item.description}</FieldDescription>
                  </FieldContent>
                ) : (
                  <Label htmlFor={checkboxId} className="cursor-pointer">
                    {item.name}
                  </Label>
                )}
              </Field>
            );
          })}
        </FieldGroup>
      ))}
    </>
  );
}
