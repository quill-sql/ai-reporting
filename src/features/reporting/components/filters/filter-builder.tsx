import { type ComponentProps, useMemo, useState } from "react";
import {
  QueryBuilder,
  ValueEditor,
  isOptionGroupArray,
  toFlatOptionArray,
  useValueSelector,
  type ActionProps,
  type OptionList,
  type RuleGroupType,
  type RuleType,
  type VersatileSelectorProps,
} from "react-querybuilder";
import type { UseReportQueryBuilder } from "@quillsql/react";
import { FilterIcon, SlidersHorizontalIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EMPTY_SELECT_VALUE } from "../field-select";
import { SearchableMultiSelect } from "../searchable-multi-select";

function toRuleValueArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(String).filter((entry) => entry.length > 0);
  }
  if (typeof value === "string") {
    return value
      .split(",")
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0);
  }
  if (value == null || value === "") return [];
  return [String(value)];
}

const VALUELESS_OPERATORS = new Set(["null", "notNull"]);

const RELATIVE_DATE_OPERATOR_KEYS = new Set([
  "inTheLast",
  "inThePrevious",
  "inTheCurrent",
]);

const RELATIVE_DATE_UNITS = [
  "hour",
  "day",
  "week",
  "month",
  "quarter",
  "year",
] as const;

function toRelativeDateUnit(rawUnit: unknown): string {
  const candidate = String(rawUnit ?? "")
    .trim()
    .toLowerCase();
  return RELATIVE_DATE_UNITS.includes(
    candidate as (typeof RELATIVE_DATE_UNITS)[number],
  )
    ? candidate
    : "day";
}

function toRelativeDateTuple(value: unknown): [unknown, string] {
  if (Array.isArray(value) && value.length >= 2) {
    return [value[0], toRelativeDateUnit(value[1])];
  }

  if (value && typeof value === "object") {
    const objectValue = value as { value?: unknown; unit?: unknown };
    if (objectValue.value !== undefined || objectValue.unit !== undefined) {
      return [objectValue.value ?? "", toRelativeDateUnit(objectValue.unit)];
    }
  }

  return ["", "day"];
}

const RQB_CONTROL_CLASSNAMES = {
  queryBuilder: "space-y-3 text-xs",
  ruleGroup: "space-y-3 rounded-lg border bg-muted/30 p-3",
  header: "flex flex-wrap items-center gap-2",
  body: "space-y-3",
  rule: "flex flex-wrap items-center gap-2.5 [&:not(:first-child)]:border-t [&:not(:first-child)]:pt-3",
  combinators: "h-8",
  fields: "h-8 min-w-[11rem]",
  operators: "h-8 min-w-[8.5rem]",
  valueSource: "h-8 min-w-[8rem]",
  value: "min-w-[11rem] flex-1",
};

function QueryBuilderActionButton({
  variant,
  label,
  title,
  disabled,
  handleOnClick,
}: ActionProps & { variant: "ghost" | "outline" }) {
  return (
    <Button
      type="button"
      size="sm"
      variant={variant}
      className={
        variant === "ghost"
          ? "h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
          : "h-7 px-2 text-xs"
      }
      title={title}
      disabled={disabled}
      onClick={(event) => handleOnClick?.(event)}
    >
      {label}
    </Button>
  );
}

function QueryBuilderAddAction(props: ActionProps) {
  return <QueryBuilderActionButton {...props} variant="outline" />;
}

function QueryBuilderRemoveAction(props: ActionProps) {
  return <QueryBuilderActionButton {...props} variant="ghost" />;
}

const RQB_CONTROL_ELEMENTS = {
  addRuleAction: QueryBuilderAddAction,
  addGroupAction: QueryBuilderAddAction,
  removeRuleAction: QueryBuilderRemoveAction,
  removeGroupAction: QueryBuilderRemoveAction,
  valueSelector: QueryBuilderValueSelector,
  valueEditor: QueryBuilderValueEditor,
};

const RQB_TRANSLATIONS = {
  addRule: { label: "+ Rule", title: "Add rule" },
  addGroup: { label: "+ Group", title: "Add group" },
  removeRule: { label: "×", title: "Remove rule" },
  removeGroup: { label: "×", title: "Remove group" },
};

/** Mirrors RQB's official shadcn registry ValueSelector. */
function QueryBuilderValueSelector({
  className,
  disabled,
  handleOnChange,
  options,
  title,
  value,
}: VersatileSelectorProps) {
  const { onChange, val } = useValueSelector({ handleOnChange, value });

  const optionContent = useMemo(() => {
    const opts = options as OptionList;
    if (isOptionGroupArray(opts)) {
      return opts.map((group) => (
        <SelectGroup key={group.label}>
          <SelectLabel>{group.label}</SelectLabel>
          {group.options.map((option) => (
            <SelectItem key={option.name} value={option.name}>
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      ));
    }
    return opts.map((option) => (
      <SelectItem key={option.name} value={option.name}>
        {option.label}
      </SelectItem>
    ));
  }, [options]);

  return (
    <Select value={val as string} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger
        className={`h-8 bg-background text-xs ${className ?? ""}`}
        title={title}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>{optionContent}</SelectContent>
    </Select>
  );
}

function QueryBuilderValueEditor(props: Parameters<typeof ValueEditor>[0]) {
  const {
    disabled,
    handleOnChange,
    inputType,
    listsAsArrays = true,
    operator,
    type,
    value,
    values,
  } = props;

  if (VALUELESS_OPERATORS.has(operator)) {
    return null;
  }

  if (RELATIVE_DATE_OPERATOR_KEYS.has(operator)) {
    const showAmountInput =
      operator !== "inTheCurrent" && operator !== "inThePrevious";
    const [rawAmount, unit] = toRelativeDateTuple(value);
    const amountText =
      rawAmount === undefined || rawAmount === null ? "" : String(rawAmount);

    const toSemanticAmount = (nextAmountRaw: string): unknown => {
      if (!showAmountInput) return 1;
      if (nextAmountRaw.trim().length === 0) return "";
      const parsed = Number(nextAmountRaw);
      return Number.isFinite(parsed) ? parsed : nextAmountRaw;
    };

    const commitRelativeDateValue = (
      nextAmountRaw: string,
      nextUnit: string,
    ) => {
      const semanticAmount = toSemanticAmount(nextAmountRaw);
      handleOnChange?.(
        listsAsArrays
          ? [semanticAmount, nextUnit]
          : `${semanticAmount},${nextUnit}`,
      );
    };

    return (
      <div className="flex min-w-[11rem] flex-1 items-center gap-1.5">
        {showAmountInput ? (
          <Input
            type="text"
            inputMode="numeric"
            disabled={disabled}
            placeholder="Amount"
            value={amountText}
            className="h-8 max-w-[5.5rem] bg-background text-xs"
            onChange={(event) =>
              commitRelativeDateValue(event.target.value, unit)
            }
          />
        ) : null}
        <Select
          value={unit}
          disabled={disabled}
          onValueChange={(nextUnit) =>
            commitRelativeDateValue(amountText, toRelativeDateUnit(nextUnit))
          }
        >
          <SelectTrigger className="h-8 min-w-[7.5rem] bg-background text-xs">
            <SelectValue placeholder="Unit" />
          </SelectTrigger>
          <SelectContent>
            {RELATIVE_DATE_UNITS.map((unitOption) => (
              <SelectItem key={unitOption} value={unitOption}>
                {unitOption}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }

  const normalizedOptions = toFlatOptionArray(values ?? []).map((option) => ({
    value: String(option.name),
    label: String(option.label),
  }));
  const isMultiSelect =
    type === "multiselect" || operator === "in" || operator === "notIn";

  if (isMultiSelect) {
    const selectedValues = toRuleValueArray(value);

    if (normalizedOptions.length > 0) {
      return (
        <div className="min-w-[11rem] flex-1">
          <SearchableMultiSelect
            disabled={disabled}
            label="Value"
            options={normalizedOptions}
            placeholder="Select values..."
            selectedValues={selectedValues}
            onChange={(nextValues) =>
              handleOnChange?.(
                listsAsArrays ? nextValues : nextValues.join(","),
              )
            }
          />
        </div>
      );
    }

    return (
      <Input
        type="text"
        disabled={disabled}
        defaultValue={selectedValues.join(", ")}
        placeholder="Values, comma-separated"
        className="h-8 min-w-[11rem] flex-1 bg-background text-xs"
        onBlur={(event) => {
          const nextValues = event.target.value
            .split(",")
            .map((entry) => entry.trim())
            .filter((entry) => entry.length > 0);
          handleOnChange?.(listsAsArrays ? nextValues : nextValues.join(","));
        }}
      />
    );
  }

  if ((type === "select" || type === "radio") && normalizedOptions.length > 0) {
    const normalizedValue = value == null ? "" : String(value);
    const selectValue =
      normalizedValue.length > 0 ? normalizedValue : EMPTY_SELECT_VALUE;

    return (
      <Select
        value={selectValue}
        disabled={disabled}
        onValueChange={(nextValue) =>
          handleOnChange?.(nextValue === EMPTY_SELECT_VALUE ? "" : nextValue)
        }
      >
        <SelectTrigger className="h-8 min-w-[11rem] flex-1 bg-background text-xs">
          <SelectValue placeholder="Select value" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={EMPTY_SELECT_VALUE}>Select value</SelectItem>
          {normalizedOptions.map((option) => (
            <SelectItem
              key={`${option.value || "__empty__"}-${option.label}`}
              value={option.value || EMPTY_SELECT_VALUE}
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  if (operator === "between" || operator === "notBetween") {
    const pair = Array.isArray(value)
      ? value.map(String)
      : String(value ?? "").split(",");
    const low = pair[0] ?? "";
    const high = pair[1] ?? "";
    const commit = (nextLow: string, nextHigh: string) =>
      handleOnChange?.(
        listsAsArrays ? [nextLow, nextHigh] : `${nextLow},${nextHigh}`,
      );

    return (
      <div className="flex min-w-[11rem] flex-1 items-center gap-1.5">
        <Input
          type={inputType || "text"}
          disabled={disabled}
          value={low}
          placeholder="From"
          className="h-8 min-w-0 flex-1 bg-background text-xs"
          onChange={(event) => commit(event.target.value, high)}
        />
        <span className="text-xs text-muted-foreground">and</span>
        <Input
          type={inputType || "text"}
          disabled={disabled}
          value={high}
          placeholder="To"
          className="h-8 min-w-0 flex-1 bg-background text-xs"
          onChange={(event) => commit(low, event.target.value)}
        />
      </div>
    );
  }

  return (
    <Input
      type={inputType || "text"}
      disabled={disabled}
      value={value == null ? "" : String(value)}
      placeholder="Value"
      className="h-8 min-w-[11rem] flex-1 bg-background text-xs"
      onChange={(event) => handleOnChange?.(event.target.value)}
    />
  );
}

function AppliedFilterRule({
  queryBuilder,
  rule,
}: {
  queryBuilder: UseReportQueryBuilder;
  rule: RuleType;
}) {
  const field = queryBuilder.props.fields.find(
    (option) => option.name === rule.field,
  );
  const misc = { fieldData: field };
  const operator = queryBuilder.props
    .getOperators(rule.field, misc)
    .find((option) => option.name === rule.operator);
  const valueOptions = queryBuilder.props.getValues(
    rule.field,
    rule.operator,
    misc,
  );
  const valueLabel = (rawValue: unknown) => {
    const match = valueOptions.find(
      (option) =>
        String(option.value ?? option.name) === String(rawValue ?? ""),
    );
    return match?.label ?? String(rawValue ?? "");
  };

  let value = "";
  if (RELATIVE_DATE_OPERATOR_KEYS.has(rule.operator)) {
    const [amount, unit] = toRelativeDateTuple(rule.value);
    value =
      rule.operator === "inTheLast"
        ? `${amount} ${unit}${Number(amount) === 1 ? "" : "s"}`
        : unit;
  } else if (rule.operator === "between" || rule.operator === "notBetween") {
    const [low, high] = toRuleValueArray(rule.value);
    value = [low, high].filter(Boolean).map(valueLabel).join(" – ");
  } else if (!VALUELESS_OPERATORS.has(rule.operator)) {
    value = toRuleValueArray(rule.value).map(valueLabel).join(", ");
  }

  return (
    <div className="flex min-w-0 items-baseline gap-1.5 rounded-md border border-input bg-background px-2.5 py-1.5 text-xs shadow-sm">
      <span
        className="min-w-0 truncate font-medium"
        title={field?.label ?? rule.field}
      >
        {field?.label ?? rule.field}
      </span>
      <span className="shrink-0 text-muted-foreground">
        {operator?.label ?? rule.operator}
      </span>
      {value ? <span className="min-w-0 truncate">{value}</span> : null}
    </div>
  );
}

function AppliedFilterGroup({
  depth = 0,
  group,
  queryBuilder,
}: {
  depth?: number;
  group: RuleGroupType;
  queryBuilder: UseReportQueryBuilder;
}) {
  const rules = group.rules.map((rule, index) => (
    <div key={rule.id ?? index} className="space-y-1">
      {index > 0 ? (
        <div className="px-2 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          {group.combinator}
        </div>
      ) : null}
      {"rules" in rule ? (
        <AppliedFilterGroup
          depth={depth + 1}
          group={rule}
          queryBuilder={queryBuilder}
        />
      ) : depth === 0 ? (
        <Card className="border-border/60 bg-muted/30 p-2">
          <AppliedFilterRule rule={rule} queryBuilder={queryBuilder} />
        </Card>
      ) : (
        <AppliedFilterRule rule={rule} queryBuilder={queryBuilder} />
      )}
    </div>
  ));

  const outlined = depth === 1 || (depth > 1 && group.rules.length > 1);

  return outlined ? (
    <Card className="space-y-1 border-border/60 bg-muted/30 p-2">{rules}</Card>
  ) : (
    <div className="space-y-1">{rules}</div>
  );
}

export function FilterBuilder({
  disabled,
  filters,
  queryBuilder,
  filterUniqueValuesLoading,
}: {
  disabled?: boolean;
  filters: unknown;
  queryBuilder: UseReportQueryBuilder;
  filterUniqueValuesLoading?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const hasAppliedFilters = (filters as RuleGroupType).rules.length > 0;

  const triggerDisabled = disabled;
  const editorDisabled = disabled || filterUniqueValuesLoading;
  const applyDisabled = editorDisabled || !queryBuilder.hasUnappliedChanges;
  // Quill exposes compatible QueryBuilder props through a package-local type,
  // so keep the adapter cast at this composition boundary.
  const adaptedQueryBuilderProps = queryBuilder.props as ComponentProps<
    typeof QueryBuilder
  >;
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && queryBuilder.hasUnappliedChanges) {
      queryBuilder.discard();
    }
    setOpen(nextOpen);
  };

  return (
    <div className="grid min-w-0 grid-cols-1 gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          Filters
        </span>
        <Popover open={open} onOpenChange={handleOpenChange}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1.5 px-2 text-xs"
              disabled={triggerDisabled}
            >
              <SlidersHorizontalIcon className="size-3" />
              Edit filters
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            sideOffset={8}
            collisionPadding={16}
            className="flex max-h-[var(--radix-popover-content-available-height)] w-[min(760px,calc(100vw-5rem))] flex-col overflow-hidden p-0"
          >
            <div className="flex shrink-0 items-center justify-between border-b px-3 py-2.5">
              <div className="flex items-center gap-2">
                <FilterIcon className="size-3.5 text-muted-foreground" />
                <span className="text-sm font-medium">Filters</span>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              <QueryBuilder
                key={queryBuilder.key}
                {...adaptedQueryBuilderProps}
                disabled={editorDisabled}
                resetOnOperatorChange
                showCombinatorsBetweenRules
                controlElements={RQB_CONTROL_ELEMENTS}
                controlClassnames={RQB_CONTROL_CLASSNAMES}
                translations={RQB_TRANSLATIONS}
              />
            </div>
            <div className="flex shrink-0 items-center justify-end gap-2 border-t px-3 py-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 px-3 text-xs"
                disabled={disabled}
                onClick={() => {
                  if (queryBuilder.hasUnappliedChanges) {
                    queryBuilder.discard();
                  }
                  setOpen(false);
                }}
              >
                {queryBuilder.hasUnappliedChanges ? "Cancel" : "Close"}
              </Button>
              <Button
                type="button"
                size="sm"
                className="h-8 px-3 text-xs"
                disabled={applyDisabled}
                onClick={() => {
                  queryBuilder.apply();
                  setOpen(false);
                }}
              >
                Apply filters
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>
      {hasAppliedFilters ? (
        <AppliedFilterGroup
          group={filters as RuleGroupType}
          queryBuilder={queryBuilder}
        />
      ) : null}
    </div>
  );
}
