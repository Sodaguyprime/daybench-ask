import { addDays, parseDate, startOfWeek } from "@/lib/format";
import { resolveAlias } from "@/openui/context";
import type { Booking, BusinessData, Employee } from "@/lib/types";
import { isIsoDate } from "../core/queries";

type Data = Pick<BusinessData, "settings" | "employees" | "services" | "customers" | "bookings">;

/** The staff the aliases name (all staff when none are given), or null if any alias is unknown. */
export function staffFor(data: Pick<Data, "settings" | "employees" | "services" | "customers">, aliases?: string[] | null): Employee[] | null {
  if (!aliases || aliases.length === 0) return data.employees;
  const out: Employee[] = [];
  for (const alias of aliases) {
    const id = alias.startsWith("s") ? resolveAlias(data, alias) : null;
    const e = id ? data.employees.find((x) => x.id === id) : undefined;
    if (!e) return null;
    out.push(e);
  }
  return out;
}

/** A booking with no staff stands for the whole business, so it belongs to everyone. */
const worksOn = (b: Booking, employeeId: string) => b.employeeIds.length === 0 || b.employeeIds.includes(employeeId);

export type StaffDay = { employee: Employee; jobs: Booking[] };

/** One day's live (not cancelled) jobs, grouped by staff member, earliest first. */
export function dayJobs(data: Data, date: string, staff?: string[]): StaffDay[] | null {
  if (!isIsoDate(date)) return null;
  const people = staffFor(data, staff);
  if (!people) return null;
  const live = data.bookings.filter((b) => b.date === date && b.status !== "cancelled").sort((a, b) => a.startHour - b.startHour);
  return people.map((employee) => ({ employee, jobs: live.filter((b) => worksOn(b, employee.id)) }));
}

/** Gaps shorter than this aren't worth offering: they're travel time between jobs. */
const MIN_FREE_HOURS = 1;

export type Window = { start: number; end: number };
export type Closed = "notWorkingDay" | "dayOff" | null;
export type Availability = { closed: Closed; rows: { employee: Employee; windows: Window[] }[] };

/** Why the business is shut on `date`, or null when it's open. */
export function closedReason(data: Pick<Data, "settings">, date: string): Closed {
  if (data.settings.daysOff.includes(date)) return "dayOff";
  return data.settings.workingDays[parseDate(date).getDay()] ? null : "notWorkingDay";
}

/**
 * Each staff member's free time between two hours on one day, clipped to opening hours.
 * Only gaps of at least an hour count. On a closed day everyone's list is empty and `closed` says why.
 */
export function freeWindows(data: Data, date: string, fromHour: number, toHour: number, staff?: string[]): Availability | null {
  const rows = dayJobs(data, date, staff);
  if (!rows || !(fromHour < toHour)) return null;
  const closed = closedReason(data, date);
  const from = Math.max(fromHour, data.settings.dayStart);
  const to = Math.min(toHour, data.settings.dayEnd);
  return {
    closed,
    rows: rows.map(({ employee, jobs }) => {
      const windows: Window[] = [];
      if (closed) return { employee, windows };
      let cursor = from;
      for (const b of [...jobs, { startHour: to, hours: 0 }]) {
        const start = Math.min(b.startHour, to);
        if (start - cursor >= MIN_FREE_HOURS) windows.push({ start: cursor, end: start });
        cursor = Math.max(cursor, b.startHour + b.hours);
      }
      return { employee, windows };
    }),
  };
}

export type WeekDay = { date: string; count: number; closed: Closed };

/** The week (Sunday first) holding `date`: each day's number of live jobs and whether it's closed. */
export function weekCounts(data: Data, date: string): WeekDay[] | null {
  if (!isIsoDate(date)) return null;
  const start = startOfWeek(date);
  return Array.from({ length: 7 }, (_, i) => {
    const d = addDays(start, i);
    const count = data.bookings.filter((b) => b.date === d && b.status !== "cancelled").length;
    return { date: d, count, closed: closedReason(data, d) };
  });
}

/**
 * The single live job matching a staff alias, a customer alias and/or an hour it covers on one day.
 * Null when nothing matches or more than one job does, so a card never guesses.
 */
export function findJob(
  data: Data,
  q: { date: string; staff?: string | null; customer?: string | null; hour?: number | null },
): Booking | null {
  if (!isIsoDate(q.date)) return null;
  // null counts as left out: the model writes null to skip a positional prop.
  const alias = (a: string | null | undefined, prefix: string) => (a == null ? undefined : a.startsWith(prefix) ? resolveAlias(data, a) : null);
  const staffId = alias(q.staff, "s");
  const customerId = alias(q.customer, "c");
  const hour = q.hour ?? undefined;
  if (staffId === null || customerId === null) return null;
  if (!staffId && !customerId && hour === undefined) return null; // the whole day is never one job
  const hits = data.bookings.filter(
    (b) =>
      b.date === q.date &&
      b.status !== "cancelled" &&
      (!staffId || worksOn(b, staffId)) &&
      (!customerId || b.customerId === customerId) &&
      (hour === undefined || (b.startHour <= hour && hour < b.startHour + b.hours)),
  );
  return hits.length === 1 ? hits[0] : null;
}
