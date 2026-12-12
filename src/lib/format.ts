// Locale-free helpers. Anything that depends on language or currency lives in use-fmt.ts.
import type { Baisa, CurrencyCode } from "./types";

/** Decimal places each currency uses. */
export const CURRENCIES: Record<CurrencyCode, number> = { OMR: 3, AED: 2, SAR: 2, QAR: 2, KWD: 3, BHD: 3, USD: 2 };

export function toAmountInput(v: Baisa, currency: CurrencyCode): string {
  return (v / 1000).toFixed(CURRENCIES[currency]);
}

/** Arabic-Indic (٠-٩) and Persian (۰-۹) digits and separators to plain "1234.5". */
export function latinDigits(value: string): string {
  return value
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, ".")
    .replace(/[٬,\s]/g, "");
}

/** Reads what someone typed into a money box. Accepts ١٢٫٥ as well as 12.5; anything else is 0. */
export function fromAmountInput(value: string): Baisa {
  const n = Number(latinDigits(value));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 1000) : 0;
}

/** First letters of up to two names. Arabic letters join up, so Arabic names get one letter. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (/[؀-ۿ]/.test(words[0])) return words[0][0];
  return words
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

// ---- Dates as plain YYYY-MM-DD strings (no time zone surprises) ----

export function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso: string, days: number): string {
  const d = parseDate(iso);
  d.setDate(d.getDate() + days);
  return isoDate(d);
}

export function today(): string {
  return isoDate(new Date());
}

/** Weeks start on Sunday (Oman working week). */
export function startOfWeek(iso: string): string {
  return addDays(iso, -parseDate(iso).getDay());
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

export function addMonths(key: string, n: number): string {
  const d = parseDate(`${key}-01`);
  d.setMonth(d.getMonth() + n);
  return isoDate(d).slice(0, 7);
}

export function daysInMonth(key: string): number {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m, 0).getDate();
}
