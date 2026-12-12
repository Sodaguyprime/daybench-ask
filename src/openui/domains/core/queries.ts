import { rangeTotals } from "@/lib/money";
import type { Baisa, BusinessData } from "@/lib/types";

export type Metric = "income" | "expenses" | "profit" | "owed";

type Data = Pick<BusinessData, "payments" | "expenses" | "bookings">;

/** A real calendar date in YYYY-MM-DD form (rejects "2026-02-30"). */
export function isIsoDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/**
 * One money figure between two dates, inclusive, computed live from the books.
 * Income counts payments received; owed counts what's unpaid on completed jobs dated in the range.
 * Null when the range is malformed, so the card can say so instead of showing a wrong number.
 */
export function statValue(data: Data, metric: Metric, from: string, to: string): Baisa | null {
  if (!isIsoDate(from) || !isIsoDate(to) || from > to) return null;
  if (metric === "owed") {
    return data.bookings
      .filter((b) => b.status === "completed" && b.date >= from && b.date <= to)
      .reduce((sum, b) => {
        const paid = data.payments.filter((p) => p.bookingId === b.id).reduce((s, p) => s + p.amount, 0);
        return sum + Math.max(0, b.price - paid);
      }, 0);
  }
  const t = rangeTotals({ ...data, owedFor: () => 0 }, from, to);
  return metric === "income" ? t.income : metric === "expenses" ? t.expenses : t.income - t.expenses;
}
