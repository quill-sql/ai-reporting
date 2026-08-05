import type { ReactNode } from "react";
import { QuillProvider } from "@quillsql/react";

import { quillConfig, quillTenants } from "@/integrations/quill/config";
import { quillTheme } from "@/integrations/quill/theme";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QuillProvider
      publicKey={quillConfig.publicKey}
      queryEndpoint={quillConfig.queryEndpoint}
      streamEndpoint={quillConfig.streamEndpoint}
      tenants={quillTenants}
      theme={quillTheme}
    >
      {children}
    </QuillProvider>
  );
}
