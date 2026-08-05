import {
  ReportDetail,
  useExport,
  useReport,
  type PivotDimensionFilter,
  type SetReportBuilderInput,
} from "@quillsql/react";

import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { quillConfig } from "@/integrations/quill/config";
import { FieldSelect } from "@/features/reporting/components/field-select";

const REPORT_ID = "69d7f1900befd3b3e127c0e0";
const ALL_VALUES = "__all_drilldown_values__";

function isDrilldown(rule: unknown, filter: PivotDimensionFilter) {
  if (typeof rule !== "object" || rule === null) return false;
  const candidate = rule as { field?: string; operator?: string };
  return (
    candidate.field === filter.field && candidate.operator === filter.operator
  );
}

function buildDrilldown(filter: PivotDimensionFilter, value: string) {
  if (filter.operator === "inBucket") {
    return {
      field: filter.field,
      operator: "inBucket" as const,
      value: {
        start: value,
        bucket: filter.dateBucket ?? "month",
      },
    };
  }

  return {
    field: filter.field,
    operator: "in" as const,
    value: [value],
  };
}

function nextDateBucket(
  filter: PivotDimensionFilter,
): SetReportBuilderInput["dateBucket"] | undefined {
  if (filter.operator !== "inBucket") return undefined;
  if (filter.dateBucket === "month") return "week";
  if (filter.dateBucket === "week") return "day";
  return undefined;
}

export function DrillDownsPage() {
  const {
    chart,
    table,
    chartLoading,
    tableLoading,
    showLegend,
    filterUniqueValuesLoading,
    dateBucket,
    dateBucketOptions,
    setFilters,
    setReport,
  } = useReport(REPORT_ID, {
    destinationDashboardName: quillConfig.dashboardName,
    dateBucketMode: "standard",
    initialState: { pagination: { pageSize: 10 } },
  });
  const { downloadCSV, isCSVLoading } = useExport(REPORT_ID);
  const selectsDisabled = chartLoading || filterUniqueValuesLoading;

  function applyFilters(
    updates: Array<{ filter: PivotDimensionFilter; value: string }>,
  ) {
    setFilters((prev) => {
      const rules: typeof prev.rules = [];

      for (const rule of prev.rules ?? []) {
        let replaced = false;
        for (const update of updates) {
          if (isDrilldown(rule, update.filter)) {
            replaced = true;
            break;
          }
        }
        if (!replaced) rules.push(rule);
      }

      for (const { filter, value } of updates) {
        if (value === ALL_VALUES) {
          continue;
        }
        rules.push(buildDrilldown(filter, value));
      }

      return { combinator: "and", rules };
    });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 p-4 lg:p-6">
      <div className="flex flex-wrap items-end gap-3">
        {[chart?.pivot?.rowFilter, chart?.pivot?.columnFilter]
          .filter((filter): filter is PivotDimensionFilter => Boolean(filter))
          .map((filter) => (
            <Field
              key={`${filter.field}-${filter.operator}`}
              className="w-full gap-1.5 sm:w-56"
            >
              <FieldLabel
                htmlFor={`drilldown-${filter.field}`}
                className="text-xs text-muted-foreground"
              >
                {filter.label}
              </FieldLabel>
              <Select
                value={filter.value ?? ALL_VALUES}
                disabled={selectsDisabled || filter.options.length === 0}
                onValueChange={(value) => applyFilters([{ filter, value }])}
              >
                <SelectTrigger
                  id={`drilldown-${filter.field}`}
                  className="h-9 bg-background"
                >
                  <SelectValue placeholder={`All ${filter.label}`} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_VALUES}>All {filter.label}</SelectItem>
                  {filter.options.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          ))}

        {dateBucketOptions.length > 0 ? (
          <div className="w-full sm:w-56">
            <FieldSelect
              label="Date bucket"
              required
              value={dateBucket}
              options={dateBucketOptions}
              disabled={chartLoading}
              onChange={(value) =>
                setReport({
                  dateBucket: value as SetReportBuilderInput["dateBucket"],
                })
              }
            />
          </div>
        ) : null}

        <Button
          className="ml-auto"
          variant="outline"
          disabled={isCSVLoading}
          onClick={() => void downloadCSV()}
        >
          {isCSVLoading ? "Downloading..." : "Download CSV"}
        </Button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <ReportDetail
          chart={chart}
          table={table}
          chartLoading={chartLoading}
          tableLoading={tableLoading}
          showLegend={showLegend}
          hideTableChartOuterBorder
          onClickChartElement={({ rowValue, columnValue }) => {
            const rowFilter = chart?.pivot?.rowFilter;
            const columnFilter = chart?.pivot?.columnFilter;
            if (!rowFilter || rowValue == null) {
              return;
            }

            const filters = [{ filter: rowFilter, value: rowValue }];

            if (columnFilter) {
              filters.push({
                filter: columnFilter,
                value: columnValue ?? ALL_VALUES,
              });
            }

            applyFilters(filters);

            const dateFilter = [rowFilter, columnFilter].find(
              (filter) => filter?.operator === "inBucket",
            );
            if (dateFilter) {
              const nextBucket = nextDateBucket(dateFilter);
              if (nextBucket) setReport({ dateBucket: nextBucket });
            }
          }}
        />
      </div>
    </div>
  );
}
