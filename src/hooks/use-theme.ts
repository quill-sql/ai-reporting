import { useState } from "react";

import { getResolvedTheme, toggleTheme as toggleDocumentTheme } from "@/theme";

export function useTheme() {
  const [resolvedTheme, setResolvedTheme] = useState(getResolvedTheme);

  const toggleTheme = () => {
    toggleDocumentTheme();
    setResolvedTheme(getResolvedTheme());
  };

  return { resolvedTheme, toggleTheme };
}
