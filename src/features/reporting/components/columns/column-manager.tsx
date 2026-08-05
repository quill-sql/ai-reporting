import { useId, useState, type CSSProperties } from "react";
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
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type {
  ColumnActions,
  ColumnSelectionOption,
  ReportColumnValue,
} from "@quillsql/react";
import {
  CheckIcon,
  GripVerticalIcon,
  PlusIcon,
  Settings2Icon,
  XIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Field, FieldLabel, FieldTitle } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { SelectOption } from "../field-select";

export type FieldSettingsValue = {
  fieldId: string;
  label: string;
  format: string;
};

export function FieldSettingsPopover({
  disabled,
  labelDisabled,
  fieldId,
  fieldOptions,
  format,
  formatOptions,
  label,
  onApply,
}: {
  disabled?: boolean;
  labelDisabled?: boolean;
  fieldId: string;
  fieldOptions?: SelectOption[];
  format: string;
  formatOptions: string[];
  label: string;
  onApply: (value: FieldSettingsValue) => void;
}) {
  const id = useId();
  const fieldSelectId = `${id}-field`;
  const labelInputId = `${id}-label`;
  const formatSelectId = `${id}-format`;
  const [open, setOpen] = useState(false);
  const [draftFieldId, setDraftFieldId] = useState(fieldId);
  const [draftLabel, setDraftLabel] = useState(label);
  const [draftFormat, setDraftFormat] = useState(format);
  const canEditField = Boolean(fieldOptions?.length);

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      setDraftFieldId(fieldId);
      setDraftLabel(label);
      setDraftFormat(format);
    }
    setOpen(nextOpen);
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7 shrink-0 text-muted-foreground"
          disabled={disabled}
          aria-label={`Edit ${label || fieldId} settings`}
        >
          <Settings2Icon className="size-3.5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="grid w-64 gap-3 p-3" align="end">
        <Field className="gap-1.5">
          {canEditField ? (
            <FieldLabel htmlFor={fieldSelectId} className="text-xs">
              Field
            </FieldLabel>
          ) : (
            <FieldTitle className="text-xs">Field</FieldTitle>
          )}
          {canEditField ? (
            <Select value={draftFieldId} onValueChange={setDraftFieldId}>
              <SelectTrigger
                id={fieldSelectId}
                className="h-8 bg-background text-xs"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {fieldOptions?.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <span
              id={fieldSelectId}
              className="truncate rounded-md border bg-muted/30 px-2 py-1.5 font-mono text-xs text-muted-foreground"
            >
              {fieldId}
            </span>
          )}
        </Field>
        <Field className="gap-1.5">
          <FieldLabel className="text-xs" htmlFor={labelInputId}>
            Label
          </FieldLabel>
          <Input
            id={labelInputId}
            className="h-8 text-xs"
            disabled={labelDisabled}
            value={draftLabel}
            placeholder="Custom label"
            onChange={(event) => setDraftLabel(event.target.value)}
          />
        </Field>
        <Field className="gap-1.5">
          <FieldLabel htmlFor={formatSelectId} className="text-xs">
            Format
          </FieldLabel>
          <Select value={draftFormat} onValueChange={setDraftFormat}>
            <SelectTrigger
              id={formatSelectId}
              className="h-8 bg-background text-xs"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {formatOptions.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Button
          type="button"
          size="sm"
          className="h-8"
          onClick={() => {
            onApply({
              fieldId: draftFieldId,
              label: draftLabel,
              format: draftFormat,
            });
            setOpen(false);
          }}
        >
          Apply
        </Button>
      </PopoverContent>
    </Popover>
  );
}

function SortableColumnItem({
  column,
  columnActions,
  columnOptions,
  defaultFormatOptions,
  structureLocked,
  disabled,
}: {
  column: ReportColumnValue;
  columnActions: ColumnActions;
  columnOptions: ColumnSelectionOption[];
  defaultFormatOptions: string[];
  structureLocked: boolean;
  disabled?: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: column.value, disabled: disabled || structureLocked });

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-1.5 rounded-md border bg-background px-2 py-1.5"
    >
      <button
        type="button"
        className="cursor-grab touch-none text-muted-foreground hover:text-foreground disabled:hidden"
        disabled={disabled || structureLocked}
        {...attributes}
        {...listeners}
      >
        <GripVerticalIcon className="size-3.5" />
      </button>
      <span className="flex-1 truncate text-sm">
        {column.label || column.value}
      </span>
      <FieldSettingsPopover
        disabled={disabled}
        labelDisabled={structureLocked}
        fieldId={column.value}
        fieldOptions={
          structureLocked
            ? undefined
            : columnOptions.map((option) => ({
                value: option.value,
                label: option.label,
              }))
        }
        label={column.label}
        format={column.format}
        formatOptions={column.formatOptions ?? defaultFormatOptions}
        onApply={(next) =>
          columnActions.update(column.value, {
            ...(structureLocked || next.fieldId === column.value
              ? {}
              : { fieldId: next.fieldId }),
            label: next.label,
            format: next.format,
          })
        }
      />
      <button
        type="button"
        disabled={disabled || structureLocked}
        className="text-muted-foreground hover:text-destructive disabled:hidden"
        onClick={() => columnActions.remove(column.value)}
        aria-label={`Remove ${column.label || column.value}`}
      >
        <XIcon className="size-3.5" />
      </button>
    </div>
  );
}

export function ColumnManager({
  columnActions,
  columns,
  columnOptions,
  columnStructureEditsLocked,
  formatOptions,
  disabled,
}: {
  columnActions: ColumnActions;
  columns: ReportColumnValue[];
  columnOptions: ColumnSelectionOption[];
  columnStructureEditsLocked: boolean;
  formatOptions: string[];
  disabled?: boolean;
}) {
  const columnValues = columns.map((column) => column.value);
  const activeValueSet = new Set(columnValues);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = columnValues.indexOf(String(active.id));
    const newIndex = columnValues.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    columnActions.reorder(oldIndex, newIndex);
  }

  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">
          Columns
        </span>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1.5 px-2 text-xs"
              disabled={disabled || columnStructureEditsLocked}
            >
              <PlusIcon className="size-3" />
              Add
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-64 p-0" align="end">
            <Command>
              <CommandInput placeholder="Search columns..." />
              <CommandList>
                <CommandEmpty>No columns found.</CommandEmpty>
                <CommandGroup>
                  {columnOptions.map((option) => {
                    const isActive = activeValueSet.has(option.value);
                    return (
                      <CommandItem
                        key={option.value}
                        value={option.value}
                        keywords={[option.label]}
                        onSelect={() => columnActions.toggle(option.value)}
                      >
                        <div
                          className={`mr-2 flex size-4 shrink-0 items-center justify-center rounded-sm border ${isActive ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/30"}`}
                        >
                          {isActive ? <CheckIcon className="size-3" /> : null}
                        </div>
                        <span className="truncate">{option.label}</span>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>

      {columns.length > 0 ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[restrictToVerticalAxis]}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={columnValues}
            strategy={verticalListSortingStrategy}
          >
            <div className="grid gap-1">
              {columns.map((column) => (
                <SortableColumnItem
                  key={column.value}
                  column={column}
                  columnActions={columnActions}
                  columnOptions={columnOptions}
                  defaultFormatOptions={formatOptions}
                  structureLocked={columnStructureEditsLocked}
                  disabled={disabled}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      ) : null}
    </div>
  );
}
