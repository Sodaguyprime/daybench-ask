import { addDays, daysInMonth, monthKey } from "@/lib/format";
import { EXPENSE_CATEGORIES, periodBuckets, rangeTotals, type Period } from "@/lib/money";
import type { Baisa, Booking, BusinessData, Expense } from "@/lib/types";
import { isIsoDate } from "../core/queries";

type Data = Pick<BusinessData, "settings" | "payments" | "expenses" | "bookings">;

const validRange = (from: string, to: string) => isIsoDate(from) && isIsoDate(to) && from <= to;

export type ProfitSummary = { income: Baisa; expenses: Baisa; profit: Baisa; jobs: number; target: Baisa };

/**
 * Income, expenses, profit and completed jobs between two dates (inclusive), with the target for
 * that range: each day is worth 1/(days in its month) of the monthly target. Null for a bad range.
 */
export function profitSummary(data: Data, from: string, to: string): ProfitSummary | null {
  if (!validRange(from, to)) return null;
  const t = rangeTotals({ ...data, owedFor: () => 0 }, from, to);
  let target = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) target += data.settings.monthlyTarget / daysInMonth(monthKey(d));
  return { income: t.income, expenses: t.expenses, profit: t.income - t.expenses, jobs: t.jobs, target: Math.round(target) };
}

export type IncomeSeries = { points: { key: string; value: Baisa | null }[]; total: Baisa; prevTotal: Baisa };

/**
 * Running income total for the week, month or year holding `date`, cut off at today (later points
 * are null), plus the previous period's income up to the same point. Null if that period hasn't started.
 */
export function incomeSeries(data: Data, period: Period, date: string, today: string): IncomeSeries | null {
  if (!isIsoDate(date)) return null;
  const whole = periodBuckets(period, date).buckets;
  if (whole[0].start > today) return null;
  const end = whole.at(-1)!.end;
  const { start, end: upTo, prevStart, prevEnd, buckets } = periodBuckets(period, end < today ? end : today);
  const received = (from: string, to: string) => data.payments.filter((p) => p.date >= from && p.date <= to).reduce((s, p) => s + p.amount, 0);
  let running = 0;
  const points = buckets.map((b) => {
    if (b.future) return { key: b.key, value: null };
    running += received(b.start, b.end);
    return { key: b.key, value: running };
  });
  return { points, total: received(start, upTo), prevTotal: received(prevStart, prevEnd) };
}

/** The category's own spelling ("supplies" → "Supplies"), or null if the books don't use it. */
export function matchCategory(data: Pick<Data, "expenses">, name: string): string | null {
  const known = new Set([...EXPENSE_CATEGORIES, ...data.expenses.map((e) => e.category)]);
  return [...known].find((c) => c.toLowerCase() === name.trim().toLowerCase()) ?? null;
}

export type ExpenseBreakdown = { total: Baisa; categories: { category: string; amount: Baisa }[]; entries: Expense[] | null };

/**
 * Spending per category between two dates, largest first. With a category, also that
 * category's entries, newest first. Null for a bad range or an unknown category.
 */
export function expenseBreakdown(data: Data, from: string, to: string, category?: string | null): ExpenseBreakdown | null {
  if (!validRange(from, to)) return null;
  const focus = category == null ? null : matchCategory(data, category);
  if (category != null && !focus) return null;
  const inRange = data.expenses.filter((e) => e.date >= from && e.date <= to);
  const sums = new Map<string, Baisa>();
  for (const e of inRange) sums.set(e.category, (sums.get(e.category) ?? 0) + e.amount);
  const categories = [...sums].map(([c, amount]) => ({ category: c, amount })).sort((a, b) => b.amount - a.amount);
  const entries = focus ? inRange.filter((e) => e.category === focus).sort((a, b) => b.date.localeCompare(a.date)) : null;
  return { total: categories.reduce((s, c) => s + c.amount, 0), categories, entries };
}

export type Owing = { booking: Booking; paid: Baisa; owed: Baisa };

/** Completed jobs not fully paid yet, newest first, with what's been paid and what's still owed. */
export function unpaidJobs(data: Pick<Data, "bookings" | "payments">): Owing[] {
  return data.bookings
    .filter((b) => b.status === "completed")
    .map((booking) => {
      const paid = data.payments.filter((p) => p.bookingId === booking.id).reduce((s, p) => s + p.amount, 0);
      return { booking, paid, owed: Math.max(0, booking.price - paid) };
    })
    .filter((r) => r.owed > 0)
    .sort((a, b) => b.booking.date.localeCompare(a.booking.date));
}

/** The WhatsApp message for a payment reminder. Takes text already formatted for the owner's language. */
export function reminderText(r: { customer: string; amount: string; service: string; date: string; business: string }): string {
  return `Hi ${r.customer}, a friendly reminder that ${r.amount} is still due for ${r.service} on ${r.date}. Thank you, ${r.business}`;
}
