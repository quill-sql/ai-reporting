const THEME_STORAGE_KEY = "theme";

export type ResolvedTheme = "light" | "dark";

function isDark(): boolean {
  return document.documentElement.classList.contains("dark");
}

function applyDark(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
  localStorage.setItem(THEME_STORAGE_KEY, dark ? "dark" : "light");
}

export function initializeTheme() {
  applyDark(localStorage.getItem(THEME_STORAGE_KEY) === "dark");
}

export function getResolvedTheme(): ResolvedTheme {
  return isDark() ? "dark" : "light";
}

export function toggleTheme() {
  applyDark(!isDark());
}
