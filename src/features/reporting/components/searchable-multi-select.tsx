import { useId, useState } from "react";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import type { SelectOption } from "./field-select";

export function SearchableMultiSelect({
  applyButtonLabel = "Apply",
  disabled,
  label,
  onChange,
  options,
  placeholder,
  selectedValues,
  showApplyButton = false,
  showLabel = false,
}: {
  applyButtonLabel?: string;
  disabled?: boolean;
  label: string;
  onChange: (values: string[]) => void;
  options: SelectOption[];
  placeholder?: string;
  selectedValues: string[];
  showApplyButton?: boolean;
  showLabel?: boolean;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  // With an Apply button, checkbox toggles and "Clear all" only change this
  // pending selection; onChange fires once when the user clicks Apply.
  const [pendingValues, setPendingValues] = useState<string[]>(selectedValues);

  const displayedValues = showApplyButton ? pendingValues : selectedValues;
  const displayedSet = new Set(displayedValues);
  const displayedOptions = options.filter((option) => {
    if (!option.joinOptions || displayedValues.length === 0) {
      return true;
    }

    // Keep selected options visible so they can be deselected.
    if (displayedSet.has(option.value)) {
      return true;
    }

    return displayedValues.some((value) => option.joinOptions?.includes(value));
  });
  const hasSelection = selectedValues.length > 0;
  const selectedLabels = (() => {
    if (selectedValues.length === 0) return placeholder ?? `Select ${label}...`;
    if (selectedValues.length === 1) {
      return (
        options.find((o) => o.value === selectedValues[0])?.label ??
        selectedValues[0]
      );
    }
    return `${selectedValues.length} selected`;
  })();

  const hasPendingChanges =
    pendingValues.length !== selectedValues.length ||
    pendingValues.some((value) => !selectedValues.includes(value));

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen && showApplyButton) {
      setPendingValues(selectedValues);
    }
    setOpen(nextOpen);
  };

  const toggleValue = (value: string) => {
    const next = displayedSet.has(value)
      ? displayedValues.filter((v) => v !== value)
      : [...displayedValues, value];
    if (showApplyButton) {
      setPendingValues(next);
    } else {
      onChange(next);
    }
  };

  return (
    <Field className="gap-1.5">
      {showLabel ? (
        <FieldLabel htmlFor={id} className="text-xs text-muted-foreground">
          {label}
        </FieldLabel>
      ) : null}
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            aria-label={showLabel ? undefined : label}
            className="h-9 w-full justify-between gap-2 bg-background text-sm font-normal"
          >
            <span
              className={`truncate ${hasSelection ? "" : "text-muted-foreground"}`}
            >
              {selectedLabels}
            </span>
            <ChevronDownIcon className="size-3.5 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-64 p-0" align="start">
          <Command>
            <CommandInput placeholder={`Search ${label.toLowerCase()}...`} />
            <CommandList>
              <CommandEmpty>No {label.toLowerCase()} found.</CommandEmpty>
              <CommandGroup>
                {displayedOptions.map((option) => {
                  const isSelected = displayedSet.has(option.value);
                  return (
                    <CommandItem
                      key={option.value}
                      value={option.value}
                      keywords={[option.label]}
                      onSelect={() => toggleValue(option.value)}
                    >
                      <div
                        className={`mr-2 flex size-4 shrink-0 items-center justify-center rounded-sm border ${isSelected ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/30"}`}
                      >
                        {isSelected ? <CheckIcon className="size-3" /> : null}
                      </div>
                      <span className="truncate">{option.label}</span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
            {showApplyButton ? (
              <>
                <Separator />
                <div className="flex items-center justify-between gap-2 p-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 px-2 text-xs"
                    disabled={pendingValues.length === 0}
                    onClick={() => setPendingValues([])}
                  >
                    Clear all
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 px-3 text-xs"
                    disabled={!hasPendingChanges || pendingValues.length === 0}
                    onClick={() => {
                      onChange(pendingValues);
                      setOpen(false);
                    }}
                  >
                    {applyButtonLabel}
                  </Button>
                </div>
              </>
            ) : selectedValues.length > 0 ? (
              <>
                <Separator />
                <div className="p-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 w-full justify-center text-xs"
                    onClick={() => onChange([])}
                  >
                    Clear all
                  </Button>
                </div>
              </>
            ) : null}
          </Command>
        </PopoverContent>
      </Popover>
    </Field>
  );
}
