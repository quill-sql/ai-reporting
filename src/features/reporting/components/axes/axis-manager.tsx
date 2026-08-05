import { useState, type CSSProperties } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { SetReportBuilderInput } from "@quillsql/react";
import { GripVerticalIcon, PlusIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import {
  FieldSettingsPopover,
  type FieldSettingsValue,
} from "../columns/column-manager";
import type { SelectOption } from "../field-select";

type ReportXAxisValue = {
  field: string;
  label: string;
  format: string;
};

type ReportYAxisFieldValue = {
  field: string;
  label: string;
  format: string;
};

type ReportYAxisValue = {
  fields?: ReportYAxisFieldValue[];
};

function SortableYAxisItem({
  disabled,
  fieldOptions,
  formatOptions,
  onApply,
  onRemove,
  series,
}: {
  disabled?: boolean;
  fieldOptions: SelectOption[];
  formatOptions: string[];
  onApply: (value: FieldSettingsValue) => void;
  onRemove?: () => void;
  series: ReportYAxisFieldValue;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: series.field, disabled });
  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };
  const displayLabel =
    fieldOptions.find((option) => option.value === series.field)?.label ??
    series.field;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-1.5 rounded-md border bg-background px-2 py-1.5"
    >
      <button
        type="button"
        className="cursor-grab touch-none text-muted-foreground hover:text-foreground disabled:cursor-default disabled:opacity-40"
        disabled={disabled || !onRemove}
        {...attributes}
        {...listeners}
      >
        <GripVerticalIcon className="size-3.5" />
      </button>
      <span className="flex-1 truncate text-sm">{displayLabel}</span>
      <FieldSettingsPopover
        disabled={disabled}
        fieldId={series.field}
        fieldOptions={fieldOptions}
        label={series.label}
        format={series.format}
        formatOptions={formatOptions}
        onApply={onApply}
      />
      {onRemove ? (
        <button
          type="button"
          disabled={disabled}
          className="text-muted-foreground hover:text-destructive disabled:opacity-40"
          onClick={onRemove}
          aria-label={`Remove ${displayLabel}`}
        >
          <XIcon className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}

export function AxisManager({
  chartType,
  disabled,
  setReport,
  showLegend,
  xAxis,
  xAxisFormatOptions,
  xAxisOptions,
  yAxis,
  yAxisFormatOptions,
  yAxisOptions,
}: {
  chartType?: string;
  disabled?: boolean;
  setReport: (updates: SetReportBuilderInput) => void;
  showLegend?: boolean;
  xAxis: ReportXAxisValue;
  xAxisFormatOptions: string[];
  xAxisOptions: SelectOption[];
  yAxis: ReportYAxisValue;
  yAxisFormatOptions: string[];
  yAxisOptions: SelectOption[];
}) {
  const [addFieldOpen, setAddFieldOpen] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const fields = yAxis.fields ?? [];
  const isPieChart =
    String(chartType ?? "")
      .trim()
      .toLowerCase() === "pie";
  const selectedFields = new Set(fields.map((field) => field.field));
  const unusedFields = yAxisOptions.filter(
    (option) => !selectedFields.has(option.value),
  );

  function updateYFields(nextFields: ReportYAxisFieldValue[]) {
    setReport({ yAxis: { fields: nextFields } });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = fields.findIndex((field) => field.field === active.id);
    const newIndex = fields.findIndex((field) => field.field === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    updateYFields(arrayMove(fields, oldIndex, newIndex));
  }

  const xAxisDisplayLabel =
    xAxisOptions.find((option) => option.value === xAxis.field)?.label ??
    xAxis.field;

  return (
    <div className="grid gap-4">
      <div className="grid gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">
          X-axis
        </span>
        <div className="flex items-center gap-1.5 rounded-md border bg-background px-2 py-1.5">
          <span className="flex-1 truncate text-sm">{xAxisDisplayLabel}</span>
          <FieldSettingsPopover
            disabled={disabled}
            fieldId={xAxis.field}
            fieldOptions={xAxisOptions}
            label={xAxis.label}
            format={xAxis.format}
            formatOptions={xAxisFormatOptions}
            onApply={(next) =>
              setReport({
                xAxis: {
                  field: next.fieldId,
                  label: next.label,
                  format: next.format,
                },
              })
            }
          />
        </div>
      </div>

      <div className="grid gap-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground">
            Y-axis
          </span>
          <Popover open={addFieldOpen} onOpenChange={setAddFieldOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 gap-1.5 px-2 text-xs"
                disabled={
                  disabled ||
                  unusedFields.length === 0 ||
                  (isPieChart && fields.length >= 1)
                }
              >
                <PlusIcon className="size-3" />
                Add
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-64 p-0" align="end">
              <Command>
                <CommandInput placeholder="Search fields..." />
                <CommandList>
                  <CommandEmpty>No fields available.</CommandEmpty>
                  <CommandGroup>
                    {unusedFields.map((option) => (
                      <CommandItem
                        key={option.value}
                        value={option.value}
                        keywords={[option.label]}
                        onSelect={() => {
                          updateYFields([
                            ...fields,
                            {
                              field: option.value,
                              label: option.label,
                              format: yAxisFormatOptions[0] ?? "string",
                            },
                          ]);
                          setAddFieldOpen(false);
                        }}
                      >
                        {option.label}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[restrictToVerticalAxis]}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={fields.map((field) => field.field)}
            strategy={verticalListSortingStrategy}
          >
            <div className="grid gap-1">
              {fields.map((series, index) => (
                <SortableYAxisItem
                  key={series.field}
                  series={series}
                  fieldOptions={yAxisOptions.filter(
                    (option) =>
                      option.value === series.field ||
                      !selectedFields.has(option.value),
                  )}
                  formatOptions={yAxisFormatOptions}
                  disabled={disabled}
                  onApply={(next) => {
                    const nextFields = [...fields];
                    nextFields[index] = {
                      ...series,
                      field: next.fieldId,
                      label: next.label,
                      format: next.format,
                    };
                    updateYFields(nextFields);
                  }}
                  onRemove={
                    fields.length > 1
                      ? () =>
                          updateYFields(
                            fields.filter(
                              (_, fieldIndex) => fieldIndex !== index,
                            ),
                          )
                      : undefined
                  }
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </div>

      <Field orientation="horizontal" className="justify-between">
        <FieldLabel
          htmlFor="show-report-legend"
          className="text-xs font-medium text-muted-foreground"
        >
          Show legend
        </FieldLabel>
        <Checkbox
          id="show-report-legend"
          checked={Boolean(showLegend)}
          disabled={disabled}
          onCheckedChange={(checked) =>
            setReport({ showLegend: checked === true })
          }
        />
      </Field>
    </div>
  );
}
