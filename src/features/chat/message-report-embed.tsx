import { ReportDetail, useReport } from "@quillsql/react";
import { PencilIcon } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { quillConfig } from "@/integrations/quill/config";

export function MessageReportEmbed({ reportId }: { reportId: string }) {
  const { chart, table, chartLoading, tableLoading, showLegend } = useReport(
    reportId,
    {
      destinationDashboardName: quillConfig.dashboardName,
      initialState: { pagination: { pageSize: 10 } },
    },
  );

  return (
    <div className="space-y-3">
      <div className="flex justify-start">
        <Button asChild size="sm" variant="outline">
          <Link
            to={`/reporting?reportId=${encodeURIComponent(reportId)}`}
            aria-label="Open in report builder"
          >
            <PencilIcon />
            Open in report builder
          </Link>
        </Button>
      </div>
      <ReportDetail
        chart={chart}
        table={table}
        chartLoading={chartLoading}
        tableLoading={tableLoading}
        showLegend={showLegend}
        hideTableChartOuterBorder
      />
    </div>
  );
}
