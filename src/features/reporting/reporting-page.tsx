import { useCallback, useState } from "react";
import {
  ReportDetail,
  useDashboard,
  useReport,
  useReportQueryBuilder,
} from "@quillsql/react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChatPanel } from "@/features/chat/chat-panel";
import { useReportingChat } from "@/features/chat/use-reporting-chat";
import { quillConfig } from "@/integrations/quill/config";
import { NO_QUERY_YET } from "@/integrations/quill/constants";
import { ReportBuilderSidebar } from "./report-builder-sidebar";

function ReportingAssistant({
  onReportGenerated,
  reportBuilderState,
}: {
  onReportGenerated: (reportId: string) => void;
  reportBuilderState: unknown;
}) {
  const chat = useReportingChat({
    welcomeMessage:
      "I can run the reporting tool for you. Ask for a KPI view and I will load the governed Quill report into this page.",
    welcomeMessageId: "reporting-welcome",
    state: reportBuilderState,
    onReportGenerated,
    reportGeneratedMessage:
      "I ran the reporting tool and loaded the report into this page.",
  });

  return <ChatPanel chat={chat} variant="sidePane" />;
}

export function ReportingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeReportId = searchParams.get("reportId") ?? "";
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const navigate = useNavigate();
  const { reload: reloadCustomReports } = useDashboard(
    quillConfig.customReportsDashboardName,
  );

  const setActiveReportId = useCallback(
    (next: string) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          if (next) {
            params.set("reportId", next);
          } else {
            params.delete("reportId");
          }
          return params;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const report = useReport(activeReportId, {
    destinationDashboardName: quillConfig.customReportsDashboardName,
    initialState: { pagination: { pageSize: 10 } },
  });

  const queryBuilder = useReportQueryBuilder({
    reportId: report.reportId,
    filters: report.filters,
    queryBuilderProps: report.filterQueryBuilderProps,
    onApply: report.setFilters,
  });

  async function handleAddToDashboard() {
    setIsSaving(true);
    setSaveError("");

    try {
      await report.saveChanges();
      await reloadCustomReports(quillConfig.customReportsDashboardName, true);
      navigate("/custom-reports");
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : "The report could not be added to the dashboard.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden lg:gap-6">
      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] overflow-hidden xl:grid-cols-[320px_minmax(0,1fr)_360px]">
        <ReportBuilderSidebar report={report} queryBuilder={queryBuilder} />
        <div className="flex min-h-0 flex-col overflow-hidden dark:bg-background xl:border-r">
          <div className="flex min-h-12 items-center justify-end gap-3 border-b px-4">
            <Input
              value={report.name}
              onChange={(event) =>
                report.setReport({ name: event.target.value })
              }
              placeholder="Untitled report"
              aria-label="Report name"
              className="mr-auto h-8 max-w-sm"
            />
            {saveError ? (
              <p className="text-sm text-destructive" role="alert">
                {saveError}
              </p>
            ) : null}
            <Button
              size="sm"
              disabled={!report.reportId || report.loading || isSaving}
              onClick={() => void handleAddToDashboard()}
            >
              {isSaving
                ? "Saving…"
                : searchParams.has("reportId")
                  ? "Save changes"
                  : "Add to dashboard"}
            </Button>
          </div>
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4 dark:bg-background">
            <ReportDetail
              chart={report.chart}
              table={report.table}
              chartLoading={report.chartLoading}
              tableLoading={report.tableLoading}
              showLegend={report.showLegend}
              hideTableChartOuterBorder
            />
          </div>
        </div>
        <div className="flex min-h-0 flex-col overflow-hidden">
          <ReportingAssistant
            reportBuilderState={report.reportBuilderState ?? NO_QUERY_YET}
            onReportGenerated={setActiveReportId}
          />
        </div>
      </div>
    </div>
  );
}
