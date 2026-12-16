// Light / dark theme. The owner's choice is a device preference (kept in this browser, apart from the
// business data, so "Restart demo" doesn't undo it). "system" follows the phone or computer setting.

export type ThemePref = "system" | "light" | "dark";
export type Theme = "light" | "dark";

export const THEME_KEY = "daybench-ask:theme";

/** Page tones from BRAND.md: also the browser bar colour on phones. */
export const THEME_COLOR: Record<Theme, string> = { light: "#fcf9f7", dark: "#151413" };

export function parsePref(raw: string | null | undefined): ThemePref {
  return raw === "light" || raw === "dark" ? raw : "system";
}

export function resolveTheme(pref: ThemePref, systemDark: boolean): Theme {
  return pref === "system" ? (systemDark ? "dark" : "light") : pref;
}

/**
 * Runs in <head> before the first paint, so a dark page never flashes light. Keep it tiny and
 * dependency-free: it's a string, not a module.
 */
export const THEME_SCRIPT = `(function(){try{var p=localStorage.getItem(${JSON.stringify(THEME_KEY)});var d=p==="dark"||(p!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.setAttribute("data-theme",d?"dark":"light")}catch(e){}})()`;

/** Puts a theme on <html> and recolours the phone's browser bar to match. */
export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) meta.content = THEME_COLOR[theme];
}

/**
 * The business's brand colour. Kept apart from `--brand` so CSS can pick the right fill per theme
 * (dark mode lightens it so the text on it stays readable). The default ink colour clears it.
 */
export function applyBrand(color: string, defaultColor: string) {
  const style = document.documentElement.style;
  if (color.toLowerCase() === defaultColor.toLowerCase()) style.removeProperty("--brand-custom");
  else style.setProperty("--brand-custom", color);
}
