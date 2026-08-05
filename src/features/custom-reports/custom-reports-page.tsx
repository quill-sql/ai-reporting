import { useState, type MouseEvent } from "react";
import { StaticChart, useDashboard, useDashboardReport } from "@quillsql/react";
import { Link } from "react-router-dom";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { quillConfig } from "@/integrations/quill/config";

function DeleteReportButton({
  reportId,
  reportName,
}: {
  reportId: string;
  reportName: string;
}) {
  const { deleteReport } = useDashboardReport(reportId);
  const [deleteError, setDeleteError] = useState("");

  function handleDelete(event: MouseEvent<HTMLButtonElement>) {
    try {
      deleteReport();
    } catch (error) {
      event.preventDefault();
      setDeleteError(
        error instanceof Error
          ? error.message
          : "The report could not be deleted.",
      );
    }
  }

  return (
    <AlertDialog
      onOpenChange={(open) => {
        if (open) setDeleteError("");
      }}
    >
      <AlertDialogTrigger asChild>
        <Button size="sm" variant="outline">
          Delete
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this report?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently delete “{reportName}”. This action cannot be
            undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {deleteError ? (
          <p className="text-sm text-destructive" role="alert">
            {deleteError}
          </p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={handleDelete}
          >
            Delete report
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function CustomReportsPage() {
  const { isLoading, sections } = useDashboard(
    quillConfig.customReportsDashboardName,
    { pageSize: 10 },
  );

  if (isLoading) {
    return (
      <div className="p-6 text-sm text-muted-foreground" role="status">
        Loading custom reports…
      </div>
    );
  }

  if (!sections || Object.keys(sections).length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="rounded-xl border border-dashed p-8 text-center">
          <h2 className="text-sm font-medium">No custom reports yet</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Build a report on the Reporting page and add it to this dashboard.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4 lg:p-6">
      <div className="space-y-6">
        {Object.entries(sections).map(([section, reports]) => (
          <section key={section || "default"} className="space-y-3">
            {section ? (
              <h2 className="text-base font-medium">{section}</h2>
            ) : null}
            <div className="grid gap-4 xl:grid-cols-2">
              {reports.map((report) => (
                <article
                  key={report.id}
                  className="overflow-hidden rounded-xl border bg-card shadow-sm"
                >
                  <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
                    <h3 className="min-w-0 truncate text-sm font-medium">
                      {report.name || "Untitled report"}
                    </h3>
                    <div className="flex shrink-0 items-center gap-2">
                      <Button asChild size="sm" variant="outline">
                        <Link
                          to={`/reporting?reportId=${encodeURIComponent(report.id)}`}
                        >
                          Edit Report
                        </Link>
                      </Button>
                      <DeleteReportButton
                        reportId={report.id}
                        reportName={report.name || "Untitled report"}
                      />
                    </div>
                  </div>
                  <div
                    className={report.chartType === "table" ? undefined : "p-3"}
                  >
                    <StaticChart
                      reportId={report.id}
                      className={
                        report.chartType === "table"
                          ? "h-[32rem] w-full"
                          : "h-72 w-full"
                      }
                    />
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
