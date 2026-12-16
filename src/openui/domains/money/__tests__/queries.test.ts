import { describe, expect, it } from "vitest";
import { demoData } from "@/lib/demo";
import { statValue } from "../../core/queries";
import { expenseBreakdown, incomeSeries, profitSummary, reminderText, unpaidJobs } from "../queries";

const TODAY = "2026-12-12";
const data = demoData(TODAY);
const TARGET = data.settings.monthlyTarget;

describe("profitSummary", () => {
  it("adds up a whole month, with the monthly target", () => {
    const s = profitSummary(data, "2026-11-01", "2026-11-30")!;
    expect(s.income).toBe(statValue(data, "income", "2026-11-01", "2026-11-30"));
    expect(s.expenses).toBe(statValue(data, "expenses", "2026-11-01", "2026-11-30"));
    expect(s.profit).toBe(s.income - s.expenses);
    expect(s.jobs).toBe(data.bookings.filter((b) => b.date.startsWith("2026-11") && b.status === "completed").length);
    expect(s.target).toBe(TARGET);
  });

  it("prorates the target by day for part of a month, and across months", () => {
    expect(profitSummary(data, "2026-12-01", "2026-12-12")!.target).toBe(Math.round((TARGET * 12) / 31));
    expect(profitSummary(data, "2026-10-01", "2026-11-30")!.target).toBe(TARGET * 2);
  });

  it("returns null for a backwards range or a malformed date", () => {
    expect(profitSummary(data, "2026-11-30", "2026-11-01")).toBeNull();
    expect(profitSummary(data, "November", "2026-11-30")).toBeNull();
  });
});

describe("incomeSeries", () => {
  const income = (from: string, to: string) => statValue(data, "income", from, to)!;

  it("this month: a running total per day up to today, nothing after, and last month to the same day", () => {
    const s = incomeSeries(data, "month", TODAY, TODAY)!;
    expect(s.points).toHaveLength(31);
    expect(s.points.slice(12).every((p) => p.value === null)).toBe(true);
    expect(s.points[11].value).toBe(income("2026-12-01", TODAY));
    expect(s.points[4].value).toBe(income("2026-12-01", "2026-12-05"));
    expect(s.total).toBe(income("2026-12-01", TODAY));
    expect(s.prevTotal).toBe(income("2026-11-01", "2026-11-12"));
  });

  it("a past month runs to its end and compares with the month before", () => {
    const s = incomeSeries(data, "month", "2026-11-17", TODAY)!;
    expect(s.points).toHaveLength(30);
    expect(s.points.at(-1)!.value).toBe(income("2026-11-01", "2026-11-30"));
    expect(s.prevTotal).toBe(income("2026-10-01", "2026-10-30"));
  });

  it("a year has one point per month", () => {
    const s = incomeSeries(data, "year", TODAY, TODAY)!;
    expect(s.points.map((p) => p.key)).toEqual(Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, "0")}`));
    expect(s.total).toBe(income("2026-01-01", TODAY));
  });

  it("returns null for a period that hasn't started or a malformed date", () => {
    expect(incomeSeries(data, "month", "2027-01-05", TODAY)).toBeNull();
    expect(incomeSeries(data, "week", "last week", TODAY)).toBeNull();
  });
});

describe("expenseBreakdown", () => {
  it("totals each category in the range, largest first, adding up to all expenses", () => {
    const b = expenseBreakdown(data, "2026-11-01", "2026-11-30")!;
    expect(b.total).toBe(statValue(data, "expenses", "2026-11-01", "2026-11-30"));
    expect(b.categories.reduce((s, c) => s + c.amount, 0)).toBe(b.total);
    expect(b.categories[0].category).toBe("Salary");
    expect(b.categories.map((c) => c.amount)).toEqual([...b.categories.map((c) => c.amount)].sort((x, y) => y - x));
    expect(b.entries).toBeNull();
  });

  it("with a category (any case), lists that category's entries, newest first", () => {
    const b = expenseBreakdown(data, "2026-10-01", "2026-12-12", "supplies")!;
    expect(b.entries!.map((e) => e.date)).toEqual(["2026-12-05", "2026-11-05", "2026-10-05"]);
    expect(b.entries!.every((e) => e.category === "Supplies")).toBe(true);
  });

  it("returns null for a bad range or a category the books don't use", () => {
    expect(expenseBreakdown(data, "2026-12-12", "2026-12-01")).toBeNull();
    expect(expenseBreakdown(data, "2026-12-01", "2026-12-12", "Lunch")).toBeNull();
  });

  it("treats a null category like a left-out one (D32)", () => {
    expect(expenseBreakdown(data, "2026-11-01", "2026-11-30", null)!.entries).toBeNull();
  });
});

describe("unpaidJobs", () => {
  it("lists the demo's two unpaid jobs and one part-paid job, newest first, with paid and owed", () => {
    const rows = unpaidJobs(data);
    expect(rows).toHaveLength(3);
    expect(rows.filter((r) => r.paid === 0)).toHaveLength(2);
    expect(rows.map((r) => r.booking.date)).toEqual([...rows.map((r) => r.booking.date)].sort().reverse());
    for (const r of rows) {
      expect(r.booking.status).toBe("completed");
      expect(r.paid + r.owed).toBe(r.booking.price);
    }
  });
});

describe("reminderText", () => {
  it("names the customer, the amount, the job and the business, and nothing else", () => {
    const text = reminderText("en", { customer: "Owen Carter", amount: "$195.00", service: "Handyman", date: "Fri, Dec 11", business: "Brightside Home Services" });
    expect(text).toBe("Hi Owen Carter, a friendly reminder that $195.00 is still due for Handyman on Fri, Dec 11. Thank you, Brightside Home Services");
  });

  it("is written in Arabic when the app is", () => {
    const text = reminderText("ar", { customer: "أوين كارتر", amount: "195.00 US$", service: "فني صيانة عامة", date: "الجمعة 11 ديسمبر", business: "برايتسايد" });
    expect(text).toBe("مرحباً أوين كارتر، نذكّرك بلطف بأن مبلغ 195.00 US$ لا يزال مستحقاً مقابل فني صيانة عامة بتاريخ الجمعة 11 ديسمبر. شكراً لك، برايتسايد");
  });
});
