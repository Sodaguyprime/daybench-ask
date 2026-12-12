// Brand colour helpers. Pure functions.

export const DEFAULT_BRAND_COLOR = "#13285c";

/** Dark presets that all keep white text readable (WCAG AA). */
export const BRAND_PRESETS = ["#13285c", "#0f5e5a", "#1f5d3a", "#7a1f2b", "#4b2a7a", "#6b3e1f", "#2b2f36"];

function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contrast ratio of white text on this colour (1 to 21). */
export function contrastWithWhite(hex: string): number {
  return 1.05 / (luminance(hex) + 0.05);
}

/** White text on buttons and the active nav needs at least 4.5:1. */
export const readableOnWhite = (hex: string) => contrastWithWhite(hex) >= 4.5;
