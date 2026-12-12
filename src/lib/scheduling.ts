// Booking rules: overlaps, recurring series and calendar lanes. Pure functions.
import { addDays } from "./format";
import type { Booking } from "./types";

export type Clash = { booking: Booking; employeeId: string | null };

const overlaps = (a: { startHour: number; hours: number }, b: { startHour: number; hours: number }) =>
  a.startHour < b.startHour + b.hours && b.startHour < a.startHour + a.hours;

/**
 * The first live booking that would double-book someone. Two bookings clash
 * when their times overlap and they share an employee. A booking with no
 * employees stands for the whole business, so it clashes with everything.
 * (The real version is a Postgres exclusion constraint.)
 */
export function findClash(
  bookings: Booking[],
  slot: { date: string; startHour: number; hours: number; employeeIds: string[] },
  ignoreId?: string,
): Clash | null {
  for (const b of bookings) {
    if (b.id === ignoreId || b.status === "cancelled" || b.date !== slot.date || !overlaps(b, slot)) continue;
    if (b.employeeIds.length === 0 || slot.employeeIds.length === 0) return { booking: b, employeeId: null };
    const shared = slot.employeeIds.find((id) => b.employeeIds.includes(id));
    if (shared) return { booking: b, employeeId: shared };
  }
  return null;
}

export type Repeat = "none" | "weekly" | "biweekly" | "every4";
export const REPEATS: Repeat[] = ["none", "weekly", "biweekly", "every4"];
const STEP: Record<Exclude<Repeat, "none">, number> = { weekly: 7, biweekly: 14, every4: 28 };

/** Visit dates for a series, starting on `start`. */
export function seriesDates(start: string, repeat: Repeat, count: number): string[] {
  if (repeat === "none") return [start];
  return Array.from({ length: Math.max(1, count) }, (_, i) => addDays(start, i * STEP[repeat]));
}

/**
 * Side-by-side lanes for one day's bookings. Overlapping bookings form a
 * group; each gets a lane, and `lanes` is how many the group needs.
 */
export function layoutDay(bookings: Booking[]): Map<string, { lane: number; lanes: number }> {
  const sorted = [...bookings].sort((a, b) => a.startHour - b.startHour || b.hours - a.hours);
  const out = new Map<string, { lane: number; lanes: number }>();
  let group: { id: string; lane: number }[] = [];
  let laneEnds: number[] = [];
  let groupEnd = -Infinity;

  const flush = () => {
    for (const g of group) out.set(g.id, { lane: g.lane, lanes: laneEnds.length });
    group = [];
    laneEnds = [];
  };

  for (const b of sorted) {
    if (b.startHour >= groupEnd) flush();
    let lane = laneEnds.findIndex((end) => end <= b.startHour);
    if (lane === -1) lane = laneEnds.push(0) - 1;
    laneEnds[lane] = b.startHour + b.hours;
    group.push({ id: b.id, lane });
    groupEnd = Math.max(groupEnd, b.startHour + b.hours);
  }
  flush();
  return out;
}
