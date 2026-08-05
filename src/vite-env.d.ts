/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_QUILL_QUERY_ENDPOINT?: string;
  readonly VITE_QUILL_STREAM_ENDPOINT?: string;
  readonly VITE_QUILL_AI_ENDPOINT?: string;
  readonly VITE_QUILL_PUBLIC_KEY?: string;
  readonly VITE_QUILL_CLIENT_ID?: string;
  readonly VITE_QUILL_DASHBOARD_NAME?: string;
  readonly VITE_QUILL_TENANT_FIELD?: string;
  readonly VITE_QUILL_TENANT_ID?: string;
  readonly VITE_QUILL_MODEL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
