import { Textarea } from "@khinemyaezin/seller-ui/components/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@khinemyaezin/seller-ui/components/select";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@khinemyaezin/seller-ui/components/field";
import {
  formatConditionLabel,
  MAX_CONDITION_NOTE_LENGTH,
  normalizeCondition,
  PRODUCT_CONDITIONS,
  requiresConditionNote,
} from "@/features/products/lib/condition-validation";
import type { ProductCondition } from "@/features/products/types";

export type ProductConditionFieldSetProps = {
  condition?: string | null;
  conditionNote?: string | null;
  onConditionChange: (next: ProductCondition) => void;
  onConditionNoteChange: (next: string) => void;
  onConditionNoteBlur?: () => void;
  conditionError?: { message?: string };
  conditionNoteError?: { message?: string };
  idPrefix?: string;
  disabled?: boolean;
};

export function ProductConditionFieldSet({
  condition,
  conditionNote,
  onConditionChange,
  onConditionNoteChange,
  onConditionNoteBlur,
  conditionError,
  conditionNoteError,
  idPrefix = "prod-info",
  disabled = false,
}: ProductConditionFieldSetProps) {
  const normalizedCondition = normalizeCondition(condition);
  const noteRequired = requiresConditionNote(normalizedCondition);
  const noteValue = conditionNote ?? "";
  const conditionId = `${idPrefix}-condition`;
  const noteId = `${idPrefix}-condition-note`;

  return (
    <>
      <Field data-invalid={Boolean(conditionError)}>
        <FieldLabel htmlFor={conditionId}>Item Condition</FieldLabel>
        <Select
          value={normalizedCondition}
          onValueChange={(value) => onConditionChange(normalizeCondition(value))}
          disabled={disabled}
        >
          <SelectTrigger id={conditionId} aria-invalid={Boolean(conditionError)}>
            <SelectValue placeholder="Select item condition" />
          </SelectTrigger>
          <SelectContent>
            {PRODUCT_CONDITIONS.map((option) => (
              <SelectItem key={option} value={option}>
                {formatConditionLabel(option)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldDescription>
          Used and Refurbished items require a short note describing wear or defects.
        </FieldDescription>
        {conditionError && <FieldError errors={[conditionError]} />}
      </Field>

      <Field data-invalid={Boolean(conditionNoteError)}>
        <div className="flex items-center justify-between gap-2">
          <FieldLabel htmlFor={noteId}>
            Condition Notes {noteRequired ? "(Required)" : "(Optional)"}
          </FieldLabel>
          <span
            className="text-xs text-muted-foreground tabular-nums"
            aria-label="Condition notes character count"
          >
            {noteValue.length}/{MAX_CONDITION_NOTE_LENGTH}
          </span>
        </div>
        <Textarea
          id={noteId}
          value={noteValue}
          maxLength={MAX_CONDITION_NOTE_LENGTH}
          disabled={disabled}
          aria-invalid={Boolean(conditionNoteError)}
          aria-required={noteRequired}
          placeholder={
            noteRequired
              ? "Describe wear, scratches, included accessories, or repairs."
              : "Optional details about packaging or handling."
          }
          onChange={(event) => onConditionNoteChange(event.target.value)}
          onBlur={onConditionNoteBlur}
        />
        {conditionNoteError && <FieldError errors={[conditionNoteError]} />}
      </Field>
    </>
  );
}
