// The customer ask box on the booking page (S12). Pure functions shared by the browser and the server.
// The model only names a service, a date and an hour; these work out the real open times.
import type { DaySlots, PublicService } from "./booking-link";
import { parseDate } from "./format";

/** One open time a customer can tap. */
export type OpenTime = { date: string; startHour: number };

const dayNumber = (iso: string) => Math.round(parseDate(iso).getTime() / 86_400_000);

/** A day away counts like this many hours away: someone free at 11 prefers 11 tomorrow to 4 pm today. */
const DAY_WEIGHT = 3;
/** At most this many suggestions from one day, so the list spans nearby days. */
const PER_DAY = 2;

/**
 * The open times nearest a wished slot, nearest first, at most `n` (at most 2 a day).
 * Distance is hours apart on the clock plus 3 per day apart. The wish itself comes first
 * when it is open. A tie goes to the earlier time.
 */
export function closestTimes(days: DaySlots[], wish: { date: string; hour: number }, n: number): OpenTime[] {
  const wishDay = dayNumber(wish.date);
  const perDay = new Map<string, number>();
  return days
    .flatMap((d) => {
      const day = dayNumber(d.date);
      return d.starts.map((startHour) => ({ date: d.date, startHour, at: day * 24 + startHour, score: Math.abs(day - wishDay) * DAY_WEIGHT + Math.abs(startHour - wish.hour) }));
    })
    .sort((a, b) => a.score - b.score || a.at - b.at)
    .filter((x) => {
      const taken = perDay.get(x.date) ?? 0;
      perDay.set(x.date, taken + 1);
      return taken < PER_DAY;
    })
    .slice(0, n)
    .map(({ date, startHour }) => ({ date, startHour }));
}

/** What a customer can narrow the open times by. Every part is optional; hours are start times, `toHour` excluded. */
export type TimeFilter = { from?: string; to?: string; fromHour?: number; toHour?: number; weekdays?: number[] };

/** The open times matching a filter, by day. Days with nothing left are dropped. */
export function matchTimes(days: DaySlots[], f: TimeFilter): DaySlots[] {
  return days
    .filter((d) => (!f.from || d.date >= f.from) && (!f.to || d.date <= f.to) && (!f.weekdays?.length || f.weekdays.includes(parseDate(d.date).getDay())))
    .map((d) => ({ ...d, starts: d.starts.filter((h) => (f.fromHour === undefined || h >= f.fromHour) && (f.toHour === undefined || h < f.toHour)) }))
    .filter((d) => d.starts.length > 0);
}

/** What `GET /api/book/<token>` returns: the business and each service's open times. Nothing private. */
export type PublicPage = { businessName: string; lang?: "en" | "ar"; services: (PublicService & { days: DaySlots[] })[] };

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const weekday = (iso: string) => WEEKDAYS[parseDate(iso).getDay()];

/** Start hours with runs of whole hours folded: [8, 9, 10, 12] → "8-10,12". */
function hourRuns(starts: number[]): string {
  const runs: number[][] = [];
  for (const h of starts) {
    const last = runs.at(-1);
    if (last && h === last[last.length - 1] + 1) last.push(h);
    else runs.push([h]);
  }
  return runs.map((r) => (r.length > 1 ? `${r[0]}-${r[r.length - 1]}` : `${r[0]}`)).join(",");
}

/**
 * The model's whole view of the business (S12): today, the services under short aliases
 * (v1, v2… by their order on the page) and each one's open start hours per day.
 * Built on the server from the public page, so it holds nothing the page doesn't show.
 */
export function bookingContext(page: PublicPage, today: string): string {
  const lines = [`today: ${today} (${weekday(today)})`, `business: ${page.businessName}`, `lang: ${page.lang ?? "en"}`, "services:"];
  page.services.forEach((s, i) => lines.push(`v${i + 1} ${s.name} (${s.hours}h)`));
  lines.push("open start hours (24h clock) by service and day:");
  page.services.forEach((s, i) => {
    for (const d of s.days) lines.push(`v${i + 1} ${weekday(d.date).slice(0, 3)} ${d.date}: ${d.full ? "full" : hourRuns(d.starts)}`);
  });
  return lines.join("\n");
}
