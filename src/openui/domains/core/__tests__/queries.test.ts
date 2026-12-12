import { describe, expect, it } from "vitest";
import { demoData } from "@/lib/demo";
import { addDays } from "@/lib/format";
import { statValue } from "../queries";

const TODAY = "2026-12-12";
const data = demoData(TODAY);
const from = addDays(TODAY, -13);

describe("statValue", () => {
  it("profit is income minus expenses over the same range", () => {
    const income = statValue(data, "income", "2026-11-01", "2026-11-30")!;
    const expenses = statValue(data, "expenses", "2026-11-01", "2026-11-30")!;
    expect(income).toBeGreaterThan(0);
    expect(statValue(data, "profit", "2026-11-01", "2026-11-30")).toBe(income - expenses);
  });

  it("owed sums what's unpaid on completed jobs dated in the range (demo: 2 unpaid + 1 part-paid in 14 days)", () => {
    const paid = (id: string) => data.payments.filter((p) => p.bookingId === id).reduce((s, p) => s + p.amount, 0);
    const owing = data.bookings.filter((b) => b.status === "completed" && b.date >= from && b.date <= TODAY && paid(b.id) < b.price);
    expect(owing).toHaveLength(3);
    expect(statValue(data, "owed", from, TODAY)).toBe(owing.reduce((s, b) => s + b.price - paid(b.id), 0));
  });

  it("returns null for a backwards range or a malformed date, so the card shows a problem instead of a wrong number", () => {
    expect(statValue(data, "income", "2026-12-01", "2026-11-01")).toBeNull();
    expect(statValue(data, "income", "Dec 1", "2026-12-12")).toBeNull();
    expect(statValue(data, "income", "2026-02-30", "2026-03-01")).toBeNull();
  });
});
