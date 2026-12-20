import type { ComponentType } from "react";

declare const SalesReportPage: ComponentType<{
  onUnauthorized?: () => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
}>;

export default SalesReportPage;
