import { addDays, addMonths, daysInMonth, isoDate, monthKey, parseDate, startOfWeek } from "./format";
import type { Store } from "./store";

type Data = Pick<Store, "payments" | "expenses" | "bookings" | "owedFor">;

/** Income is counted when money is received (payments), not when booked. */
export function monthTotals(store: Data, key: string) {
  const payments = store.payments.filter((p) => p.date.startsWith(key));
  const income = payments.reduce((s, p) => s + p.amount, 0);
  const expenses = store.expenses.filter((e) => e.date.startsWith(key)).reduce((s, e) => s + e.amount, 0);
  const jobs = store.bookings.filter((b) => b.date.startsWith(key) && b.status === "completed").length;
  const owedAll = store.bookings.reduce((s, b) => s + store.owedFor(b), 0);
  const byMethod = { cash: 0, transfer: 0, card: 0 };
  for (const p of payments) byMethod[p.method] += p.amount;
  return { income, expenses, jobs, owedAll, byMethod, payments };
}

export type Period = "week" | "month" | "year";

/** Totals between two ISO dates, inclusive. */
export function rangeTotals(store: Data, start: string, end: string) {
  const inRange = (d: string) => d >= start && d <= end;
  return {
    income: store.payments.filter((p) => inRange(p.date)).reduce((s, p) => s + p.amount, 0),
    expenses: store.expenses.filter((e) => inRange(e.date)).reduce((s, e) => s + e.amount, 0),
    jobs: store.bookings.filter((b) => inRange(b.date) && b.status === "completed").length,
  };
}

export type Bucket = { key: string; start: string; end: string; future: boolean };

/**
 * Chart points for a period: days for week/month, months for year.
 * `prev` is the same stretch of the previous period up to the same point,
 * so "vs last month" on the 9th compares 1–9 with 1–9.
 */
export function periodBuckets(period: Period, today: string) {
  const buckets: Bucket[] = [];
  let start: string, end: string, prevStart: string, prevEnd: string;

  if (period === "week") {
    start = startOfWeek(today);
    end = addDays(start, 6);
    for (let i = 0; i < 7; i++) {
      const d = addDays(start, i);
      buckets.push({ key: d, start: d, end: d, future: d > today });
    }
    prevStart = addDays(start, -7);
    prevEnd = addDays(today, -7);
  } else if (period === "month") {
    const key = monthKey(today);
    start = `${key}-01`;
    end = `${key}-${String(daysInMonth(key)).padStart(2, "0")}`;
    for (let i = 0; i < daysInMonth(key); i++) {
      const d = addDays(start, i);
      buckets.push({ key: d, start: d, end: d, future: d > today });
    }
    const prevKey = addMonths(key, -1);
    prevStart = `${prevKey}-01`;
    const day = Math.min(parseDate(today).getDate(), daysInMonth(prevKey));
    prevEnd = `${prevKey}-${String(day).padStart(2, "0")}`;
  } else {
    const y = today.slice(0, 4);
    start = `${y}-01-01`;
    end = `${y}-12-31`;
    for (let m = 1; m <= 12; m++) {
      const key = `${y}-${String(m).padStart(2, "0")}`;
      buckets.push({ key, start: `${key}-01`, end: `${key}-${daysInMonth(key)}`, future: `${key}-01` > today });
    }
    const prevYear = parseDate(today);
    prevYear.setFullYear(prevYear.getFullYear() - 1);
    prevStart = `${Number(y) - 1}-01-01`;
    prevEnd = isoDate(prevYear);
  }
  return { start, end: end < today ? end : today, prevStart, prevEnd, buckets };
}

export const EXPENSE_CATEGORIES = ["Supplies", "Fuel", "Car", "Phone", "Equipment", "Salary", "Other"];
