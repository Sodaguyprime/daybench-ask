// Brand colour helpers. Pure functions.

export const DEFAULT_BRAND_COLOR = "#030302";

/** Dark presets that all keep white text readable (WCAG AA). */
export const BRAND_PRESETS = ["#030302", "#13285c", "#0f5e5a", "#1f5d3a", "#7a1f2b", "#4b2a7a", "#6b3e1f", "#2b2f36"];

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

/**
 * Staff colours cycle through the five area pastels, in BRAND.md order (sched, money, cust, docs, alert).
 * Full class names, so Tailwind sees them: `fill` for a booked block, `tint` for a done one, `ring` for its inset edge.
 */
const STAFF_TONES = [
  { fill: "bg-sched", tint: "bg-sched-tint", ring: "ring-sched-deep/40" },
  { fill: "bg-money", tint: "bg-money-tint", ring: "ring-money-deep" },
  { fill: "bg-cust", tint: "bg-cust-tint", ring: "ring-cust-deep" },
  { fill: "bg-docs", tint: "bg-docs-tint", ring: "ring-docs-deep" },
  { fill: "bg-alert", tint: "bg-alert-tint", ring: "ring-alert-deep/40" },
] as const;

export type StaffTone = (typeof STAFF_TONES)[number];

/** A staff member's colour, from their place in the team list. */
export function staffTone(employeeId: string | undefined, employees: readonly { id: string }[]): StaffTone {
  const i = employees.findIndex((e) => e.id === employeeId);
  return STAFF_TONES[Math.max(i, 0) % STAFF_TONES.length];
}
