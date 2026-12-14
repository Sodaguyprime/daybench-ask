import { addDays, parseDate } from "@/lib/format";
import type { Lang } from "@/lib/i18n";

/**
 * Recorded chip answers name real dates ("What's on tomorrow?" → DayTimeline("2026-12-15")),
 * but the demo data is built from the visitor's today. So a recording keeps placeholders
 * and the replay fills them in (D36). Days the model writes in words ("Tuesday, December 15")
 * get placeholders too: `{{tomorrow:long}}`, `{{tomorrow:md}}` (December 15), `{{tomorrow:wd}}` (Tuesday),
 * and `{{month:long}}` (December 2026).
 */

/** How the model writes a day in words. English is en-US (the demo is a dollar business, D21). */
const LOCALES: Record<Lang, string> = { en: "en-US", ar: "ar-OM-u-nu-latn" };
const FORMS = {
  long: { weekday: "long", month: "long", day: "numeric" },
  md: { month: "long", day: "numeric" },
  wd: { weekday: "long" },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>;

/** The first Thursday after `today`, the same day the demo's free-Thursday story uses. */
function nextThursday(today: string): string {
  let d = addDays(today, 1);
  while (parseDate(d).getDay() !== 4) d = addDays(d, 1);
  return d;
}

/** The last day of `today`'s month. */
function monthEnd(today: string): string {
  return addDays(`${addDays(`${today.slice(0, 7)}-28`, 4).slice(0, 7)}-01`, -1);
}

/**
 * Each placeholder's value on a given day, in the order the recorder swaps them: longer
 * forms first ("Tuesday, December 15" before "Tuesday"), full dates before the month they contain.
 */
function values(today: string, lang: Lang): [placeholder: string, value: string][] {
  const days = { today, tomorrow: addDays(today, 1), nextThursday: nextThursday(today) };
  const words = (Object.keys(FORMS) as (keyof typeof FORMS)[]).flatMap((form) =>
    Object.entries(days).map(([name, iso]): [string, string] => [
      `{{${name}:${form}}}`,
      parseDate(iso).toLocaleDateString(LOCALES[lang], FORMS[form]),
    ]),
  );
  return [
    ["{{month:long}}", parseDate(today).toLocaleDateString(LOCALES[lang], { month: "long", year: "numeric" })],
    ...words,
    ...Object.entries(days).map(([name, iso]): [string, string] => [`{{${name}}}`, iso]),
    ["{{monthStart}}", `${today.slice(0, 7)}-01`],
    ["{{monthEnd}}", monthEnd(today)],
    ["{{month}}", today.slice(0, 7)],
  ];
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The recording with the visitor's dates put in. */
export function fillDates(text: string, today: string, lang: Lang): string {
  return values(today, lang).reduce((s, [p, v]) => s.replaceAll(p, v), text);
}

/** An answer recorded on `today`, with its dates turned into placeholders. Used by the recorder. */
export function toPlaceholders(text: string, today: string, lang: Lang): string {
  // A value two placeholders share can't be told apart: tomorrow and next Thursday on a
  // Wednesday, "Thursday" for today and next Thursday on a Thursday, today and the month's
  // end on its last day.
  const vals = values(today, lang);
  for (const [i, [p, v]] of vals.entries()) {
    const twin = vals.find(([, w], j) => j > i && w === v);
    if (twin) {
      const weekday = parseDate(today).toLocaleDateString("en-US", { weekday: "long" });
      throw new Error(`Can't record on ${today} (${weekday}): ${p} and ${twin[0]} are the same date. Record on another day.`);
    }
  }
  // Whole values only: "2026-12" not inside "2026-12-15", "December 1" not inside "December 15",
  // "Tuesday" not inside a longer word.
  return vals.reduce((s, [p, v]) => s.replace(new RegExp(`(?<![\\p{L}\\p{N}-])${escape(v)}(?![\\p{L}-]|-?\\p{N})`, "gu"), p), text);
}

/** ISO dates and months left in a recording that no placeholder covers. The recorder stops on these. */
export function strayDates(text: string): string[] {
  return text.match(/(?<![\d-])\d{4}-\d{2}(?:-\d{2})?(?![\d-]*\d)/g) ?? [];
}

const MONTHS = "January|February|March|April|May|June|July|August|September|October|November|December";
const AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

/**
 * Calendar dates left in words after the placeholders ("December 21", "November 2026", "21 ديسمبر"), which a
 * replay can't move. A weekday on its own ("Who's free Friday?") reads the same any week, so it stays.
 */
export function spelledDates(text: string): string[] {
  return [
    ...(text.match(new RegExp(`\\b(?:${MONTHS})\\s+(?:\\d{1,2}|\\d{4})\\b|\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:${MONTHS})\\b`, "g")) ?? []),
    ...AR_MONTHS.filter((m) => text.includes(m)),
  ];
}
