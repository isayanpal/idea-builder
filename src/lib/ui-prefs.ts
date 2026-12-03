/**
 * Remembers small layout choices in a cookie, so the server can render the
 * right layout on the first paint (no flash of an open panel that then closes).
 */
export function savePref(name: string, value: string): void {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
}

export const SIDEBAR_COOKIE = "ib_sidebar";
export const OUTLINE_COOKIE = "ib_outline";
export const THEME_COOKIE = "ib_theme";
export type Theme = "light" | "dark";

export function parseTheme(value: string | undefined): Theme {
  return value === "dark" ? "dark" : "light";
}
