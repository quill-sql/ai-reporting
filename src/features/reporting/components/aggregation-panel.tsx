import type { SetReportBuilderInput } from "@quillsql/react";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EMPTY_SELECT_VALUE, type SelectOption } from "./field-select";

export function AggregationPanel({
  aggregations,
  aggregationOptions,
  disabled,
  setReport,
}: {
  aggregations: string[];
  aggregationOptions: SelectOption[];
  disabled?: boolean;
  setReport: (next: SetReportBuilderInput) => void;
}) {
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">
          Aggregations
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 gap-1.5 px-2 text-xs"
          disabled={disabled}
          onClick={() =>
            setReport({
              aggregations: [...aggregations, ""],
            })
          }
        >
          <PlusIcon className="size-3" />
          Add
        </Button>
      </div>

      {aggregations.length > 0 ? (
        <div className="grid gap-1.5">
          {aggregations.map((aggregation, index) => {
            const selectValue = aggregation || EMPTY_SELECT_VALUE;

            return (
              <div key={index} className="flex gap-1.5">
                <Select
                  value={selectValue}
                  disabled={disabled || aggregationOptions.length === 0}
                  onValueChange={(nextValue) => {
                    const resolved =
                      nextValue === EMPTY_SELECT_VALUE ? "" : nextValue;
                    setReport({
                      aggregations: aggregations.map((current, i) =>
                        i === index ? resolved : current,
                      ),
                    });
                  }}
                >
                  <SelectTrigger className="h-9 flex-1 bg-background">
                    <SelectValue placeholder="Select measure" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={EMPTY_SELECT_VALUE}>None</SelectItem>
                    {aggregationOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-9 w-9 shrink-0 p-0 text-muted-foreground hover:text-destructive"
                  disabled={disabled}
                  onClick={() =>
                    setReport({
                      aggregations: aggregations.filter((_, i) => i !== index),
                    })
                  }
                >
                  <Trash2Icon className="size-3.5" />
                </Button>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
