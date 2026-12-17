// The customer ask box on the booking page (S12). Pure functions shared by the browser and the server.
// The model only names a service, a date and an hour; these work out the real open times.
import type { DaySlots } from "./booking-link";
import { parseDate } from "./format";

/** One open time a customer can tap. */
export type OpenTime = { date: string; startHour: number };

const dayNumber = (iso: string) => Math.round(parseDate(iso).getTime() / 86_400_000);

/**
 * The open times nearest a wished slot on the calendar (hours apart), nearest first, at most `n`.
 * The wish itself comes first when it is open. A tie goes to the earlier time.
 */
export function closestTimes(days: DaySlots[], wish: { date: string; hour: number }, n: number): OpenTime[] {
  const wishAt = dayNumber(wish.date) * 24 + wish.hour;
  return days
    .flatMap((d) => d.starts.map((startHour) => ({ date: d.date, startHour, at: dayNumber(d.date) * 24 + startHour })))
    .sort((a, b) => Math.abs(a.at - wishAt) - Math.abs(b.at - wishAt) || a.at - b.at)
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
