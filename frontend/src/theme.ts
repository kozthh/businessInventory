export type Theme = "light" | "dark";

export const themeStorageKey = "stockroom-theme";

export function getInitialTheme(): Theme {
  const savedTheme = window.localStorage.getItem(themeStorageKey);
  if (savedTheme === "light" || savedTheme === "dark") return savedTheme;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  const pageColor = getComputedStyle(document.documentElement)
    .getPropertyValue("--page-bg")
    .trim();
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute("content", pageColor);
}
