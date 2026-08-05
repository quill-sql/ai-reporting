const fontFamily =
  'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", sans-serif';

const chartColors = [
  "#F59F0A",
  "#6467F2",
  "#14B8A5",
  "#F43E5C",
  "#3C83F6",
  "#895AF6",
];

export const quillTheme = {
  fontFamily,
  backgroundColor: "hsl(var(--background))",
  hoverBackgroundColor: "hsl(var(--accent))",
  primaryTextColor: "hsl(var(--foreground))",
  secondaryTextColor: "hsl(var(--muted-foreground))",
  chartLabelFontFamily: fontFamily,
  chartLabelColor: "hsl(var(--muted-foreground))",
  chartTickColor: "hsl(var(--border))",
  chartColors,
  borderColor: "hsl(var(--border))",
  borderWidth: 1,
  primaryButtonColor: "hsl(var(--primary))",
  primaryButtonTextColor: "hsl(var(--primary-foreground))",
  hoverPrimaryButtonColor: "hsl(var(--primary) / 0.9)",
  loadingStateBackgroundColor: "hsl(var(--muted))",
};
