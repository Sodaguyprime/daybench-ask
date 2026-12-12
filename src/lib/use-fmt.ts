"use client";

import { localeFor, translate, type TKey } from "./i18n";
import { CURRENCIES, parseDate } from "./format";
import { daysUntil } from "./documents";
import { useStore } from "./store";
import type { Baisa } from "./types";

/** Language-, digit- and currency-aware formatting, driven by Settings. */
export function useFmt() {
  const { settings } = useStore();
  const { lang, currency } = settings;
  const locale = localeFor(lang, settings.numerals, currency);
  const decimals = CURRENCIES[currency];
  const t = (key: TKey, vars?: Record<string, string | number>) => translate(lang, key, vars, locale);

  const number = (v: Baisa, short = false) => {
    const whole = short && v % 1000 === 0;
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits: whole ? 0 : decimals,
      maximumFractionDigits: whole ? 0 : decimals,
    }).format(v / 1000);
  };

  const time = (hour: number) => {
    const d = new Date(2000, 0, 1, Math.floor(hour), Math.round((hour % 1) * 60));
    return d.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit", hour12: true });
  };

  return {
    lang,
    locale,
    currency,
    decimals,
    dir: lang === "ar" ? ("rtl" as const) : ("ltr" as const),
    t,
    /** Money as a bare number, in the currency's decimals. */
    number,
    /** A plain count (jobs, day of the month, rank) in the chosen digits. */
    n: (v: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(v),
    /** 0.45 -> "45%" (or "٤٥٪"). */
    percent: (ratio: number) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(ratio),
    /** Plain-text money, for titles, aria labels and sentences. */
    moneyText: (v: Baisa) =>
      new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(v / 1000),
    time,
    timeRange: (start: number, hours: number) => `${time(start)} – ${time(start + hours)}`,
    date: (iso: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) =>
      parseDate(iso).toLocaleDateString(locale, opts),
    /** "in 12 days", "today", "expired 5 days ago". */
    expiryWhen: (expiry: string, now: string) => {
      const d = daysUntil(expiry, now);
      if (d < 0) return t("tm.daysAgo", { n: -d });
      return d === 0 ? t("tm.today") : t("tm.inDays", { n: d });
    },
    month: (key: string, opts: Intl.DateTimeFormatOptions = { month: "long", year: "numeric" }) =>
      parseDate(`${key}-01`).toLocaleDateString(locale, opts),
  };
}

export type Fmt = ReturnType<typeof useFmt>;
