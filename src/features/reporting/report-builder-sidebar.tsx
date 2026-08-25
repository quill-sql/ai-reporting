import {
  useReport,
  type SetReportBuilderInput,
  type UseReportQueryBuilder,
} from "@quillsql/react";
import { Separator } from "@/components/ui/separator";
import { AggregationPanel } from "./components/aggregation-panel";
import { AxisManager } from "./components/axes/axis-manager";
import { ColumnManager } from "./components/columns/column-manager";
import { FieldSelect } from "./components/field-select";
import { FilterBuilder } from "./components/filters/filter-builder";
import { SearchableMultiSelect } from "./components/searchable-multi-select";

type ReportBuilderSidebarProps = {
  queryBuilder: UseReportQueryBuilder;
  report: ReturnType<typeof useReport>;
};

export function ReportBuilderSidebar({
  queryBuilder,
  report,
}: ReportBuilderSidebarProps) {
  const {
    aggregations,
    aggregationOptions,
    chartLoading,
    chartSort,
    chartSortOptions,
    chartType,
    chartTypeOptions,
    columnActions,
    columns,
    columnOptions,
    columnStructureEditsLocked,
    datasourceOptions,
    datasources,
    dateBucket,
    dateBucketOptions,
    filterUniqueValuesLoading,
    groupColumnsBy,
    groupColumnsByOptions,
    groupRowsBy,
    groupRowsByOptions,
    setReport,
    showLegend,
    sort,
    sortOptions,
    tableFormatOptions,
    xAxis,
    xAxisFormatOptions,
    xAxisOptions,
    yAxis,
    yAxisFormatOptions,
    yAxisOptions,
  } = report;

  return (
    <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-4 pt-4 xl:border-r">
      <SearchableMultiSelect
        label="Datasources"
        placeholder="Select tables..."
        selectedValues={datasources}
        options={datasourceOptions}
        showLabel
        showApplyButton
        applyButtonLabel="Select datasources"
        disabled={chartLoading || datasourceOptions.length === 0}
        onChange={(nextIds) => setReport({ datasources: nextIds })}
      />
      <FieldSelect
        label="Group rows by"
        value={groupRowsBy}
        options={groupRowsByOptions}
        disabled={chartLoading}
        onChange={(value) => setReport({ groupRowsBy: value })}
      />
      <FieldSelect
        label="Group columns by"
        value={groupColumnsBy}
        options={groupColumnsByOptions}
        disabled={chartLoading || !groupRowsBy}
        onChange={(value) => setReport({ groupColumnsBy: value })}
      />
      <FieldSelect
        label="Sort by"
        value={sort}
        options={sortOptions}
        disabled={chartLoading}
        onChange={(value) => setReport({ sort: value })}
      />
      <AggregationPanel
        aggregations={aggregations}
        aggregationOptions={aggregationOptions ?? []}
        disabled={chartLoading}
        setReport={setReport}
      />
      <FilterBuilder
        disabled={chartLoading}
        filters={report.filters}
        queryBuilder={queryBuilder}
        filterUniqueValuesLoading={filterUniqueValuesLoading}
      />
      <Separator />
      <FieldSelect
        label="Chart type"
        required
        value={chartType}
        options={chartTypeOptions}
        disabled={chartLoading}
        onChange={(value) =>
          setReport({
            chartType: value as SetReportBuilderInput["chartType"],
          })
        }
      />
      <FieldSelect
        label="Chart sort"
        emptyLabel="No chart sorting"
        value={chartSort}
        options={chartSortOptions}
        disabled={
          chartLoading || chartType === "table" || chartSortOptions.length === 0
        }
        onChange={(value) => setReport({ chartSort: value })}
      />
      {dateBucketOptions.length > 0 && (
        <FieldSelect
          label="Date bucket"
          emptyLabel="Dynamic"
          value={dateBucket}
          options={dateBucketOptions}
          disabled={chartLoading}
          onChange={(value) =>
            setReport({
              dateBucket: value as SetReportBuilderInput["dateBucket"],
            })
          }
        />
      )}
      {chartType !== "table" ? (
        <AxisManager
          chartType={chartType}
          disabled={chartLoading}
          setReport={setReport}
          showLegend={showLegend}
          xAxis={xAxis}
          xAxisFormatOptions={xAxisFormatOptions}
          xAxisOptions={xAxisOptions}
          yAxis={yAxis}
          yAxisFormatOptions={yAxisFormatOptions}
          yAxisOptions={yAxisOptions}
        />
      ) : null}
      <Separator />
      <ColumnManager
        columnActions={columnActions}
        columns={columns}
        columnOptions={columnOptions}
        columnStructureEditsLocked={columnStructureEditsLocked}
        formatOptions={tableFormatOptions ?? []}
        disabled={chartLoading}
      />
    </div>
  );
}
