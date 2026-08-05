import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { AppShell } from "@/app/app-shell";
import { DrillDownsPage } from "@/features/drilldowns/drill-downs-page";
import { ChatRoute } from "@/routes/chat-route";
import { CustomReportsRoute } from "@/routes/custom-reports-route";
import { ReportingRoute } from "@/routes/reporting-route";

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Navigate to="/reporting" replace />} />
          <Route path="reporting" element={<ReportingRoute />} />
          <Route path="drilldowns" element={<DrillDownsPage />} />
          <Route
            path="drill-downs"
            element={<Navigate to="/drilldowns" replace />}
          />
          <Route path="chat" element={<ChatRoute />} />
          <Route path="custom-reports" element={<CustomReportsRoute />} />
          <Route path="*" element={<Navigate to="/reporting" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
