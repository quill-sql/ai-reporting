import { useId } from "react";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const EMPTY_SELECT_VALUE = "__acme_demo_empty__";

export type SelectOption = {
  label: string;
  value: string;
  format?: string;
  joinOptions?: string[];
};

export function FieldSelect({
  disabled,
  emptyLabel = "None",
  label,
  onChange,
  options,
  required,
  value,
}: {
  disabled?: boolean;
  emptyLabel?: string;
  label: string;
  onChange: (value: string) => void;
  options?: SelectOption[];
  required?: boolean;
  value?: string | null;
}) {
  const id = useId();
  const selectOptions = (options ?? []).filter((option) => option.value !== "");
  const selectValue = value || (required ? "" : EMPTY_SELECT_VALUE);

  return (
    <Field className="gap-1.5">
      <FieldLabel htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </FieldLabel>
      <Select
        value={selectValue}
        required={required}
        disabled={disabled || selectOptions.length === 0}
        onValueChange={(nextValue) =>
          onChange(nextValue === EMPTY_SELECT_VALUE ? "" : nextValue)
        }
      >
        <SelectTrigger id={id} className="h-9 bg-background">
          <SelectValue placeholder={emptyLabel} />
        </SelectTrigger>
        <SelectContent>
          {!required ? (
            <SelectItem value={EMPTY_SELECT_VALUE}>{emptyLabel}</SelectItem>
          ) : null}
          {selectOptions.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}
