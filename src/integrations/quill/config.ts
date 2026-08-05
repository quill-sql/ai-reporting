const env = import.meta.env;

function parseTenantId(value: string | undefined): string | number {
  if (value === undefined || value.trim() === "") {
    return 1;
  }

  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : value;
}

const publicKey = env.VITE_QUILL_PUBLIC_KEY ?? "696d2a5aaabc6b9d2de4985a";

export const quillConfig = {
  queryEndpoint:
    env.VITE_QUILL_QUERY_ENDPOINT ??
    "https://quill-server-pr-459.fly.dev/cloud/engine",
  streamEndpoint:
    env.VITE_QUILL_STREAM_ENDPOINT ??
    "https://quill-server-pr-459.fly.dev/cloud/engine/stream",
  aiEndpoint:
    env.VITE_QUILL_AI_ENDPOINT ?? "https://quill-server-pr-459.fly.dev/ai",
  publicKey,
  clientId: env.VITE_QUILL_CLIENT_ID ?? publicKey,
  dashboardName: env.VITE_QUILL_DASHBOARD_NAME ?? "Stats",
  customReportsDashboardName:
    env.VITE_QUILL_CUSTOM_REPORTS_DASHBOARD_NAME ?? "Custom Reports",
  tenantField: env.VITE_QUILL_TENANT_FIELD ?? "organization_id",
  tenantId: parseTenantId(env.VITE_QUILL_TENANT_ID),
  model: env.VITE_QUILL_MODEL ?? "gemini-3-flash-preview",
} as const;

export const quillTenants = [
  {
    tenantField: quillConfig.tenantField,
    tenantIds: [quillConfig.tenantId],
  },
];
