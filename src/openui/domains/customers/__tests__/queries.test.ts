import { describe, expect, it } from "vitest";
import { demoData } from "@/lib/demo";
import { addDays } from "@/lib/format";
import { bookingPrice, customerHistory, customerList, customerRow, rebookDefaults } from "../queries";

const TODAY = "2026-12-12";
const data = demoData(TODAY);
const byName = (name: string) => data.customers.find((c) => c.name === name)!;
const paid = (bookingId: string) => data.payments.filter((p) => p.bookingId === bookingId).reduce((s, p) => s + p.amount, 0);

describe("customerRow", () => {
  it("adds up one customer: jobs (not cancelled), money paid, last visit and next visit", () => {
    const amira = byName("Amira Haddad"); // the weekly regular
    const live = data.bookings.filter((b) => b.customerId === amira.id && b.status !== "cancelled");
    const row = customerRow(data, TODAY, amira.id)!;
    expect(row.jobs).toBe(live.length);
    expect(row.spent).toBe(live.reduce((s, b) => s + paid(b.id), 0));
    expect(row.lastVisit).toBe(
      live
        .filter((b) => b.status === "completed")
        .map((b) => b.date)
        .sort()
        .at(-1),
    );
    expect(row.nextVisit! > TODAY).toBe(true); // her series continues
  });

  it("is null for an unknown customer", () => {
    expect(customerRow(data, TODAY, "nope")).toBeNull();
  });
});

describe("customerList", () => {
  it("'who hasn't booked in 2 months': the lapsed regulars, longest gap first, none with a booking ahead", () => {
    const rows = customerList(data, TODAY, { sort: "lapsed", notSinceDays: 60 })!;
    const names = rows.map((r) => r.name);
    expect(names).toEqual(expect.arrayContaining(["Elena Rossi", "Marcus Johnson"]));
    const cutoff = addDays(TODAY, -60);
    for (const r of rows) {
      expect(r.lastVisit! <= cutoff).toBe(true);
      expect(r.nextVisit).toBeNull();
    }
    const visits = rows.map((r) => r.lastVisit!);
    expect(visits).toEqual([...visits].sort());
  });

  it("'best customers': highest spend first, cut to the limit", () => {
    const rows = customerList(data, TODAY, { sort: "spent", limit: 5 })!;
    expect(rows).toHaveLength(5);
    const spent = rows.map((r) => r.spent);
    expect(spent).toEqual([...spent].sort((a, b) => b - a));
    expect(rows[0].spent).toBe(Math.max(...data.customers.map((c) => customerRow(data, TODAY, c.id)!.spent)));
  });

  it("'recent' puts the latest visit first and leaves out people never seen", () => {
    const rows = customerList(data, TODAY, { sort: "recent" })!;
    expect(rows.every((r) => r.lastVisit)).toBe(true);
    const visits = rows.map((r) => r.lastVisit!);
    expect(visits).toEqual([...visits].sort().reverse());
  });

  it("'name' lists everyone A to Z", () => {
    const rows = customerList(data, TODAY, { sort: "name" })!;
    expect(rows).toHaveLength(data.customers.length);
    expect(rows[0].name.localeCompare(rows[1].name)).toBeLessThan(0);
  });

  it("treats notSinceDays 0 as no filter (the model writes 0 to reach the limit argument)", () => {
    expect(customerList(data, TODAY, { sort: "spent", notSinceDays: 0, limit: 5 })).toEqual(
      customerList(data, TODAY, { sort: "spent", limit: 5 }),
    );
  });

  it("is null for nonsense limits, so the card can say so", () => {
    expect(customerList(data, TODAY, { sort: "spent", notSinceDays: -3 })).toBeNull();
    expect(customerList(data, TODAY, { sort: "spent", limit: 0 })).toBeNull();
  });
});

describe("customerHistory", () => {
  it("lists one customer's bookings, newest first", () => {
    const elena = byName("Elena Rossi");
    const hist = customerHistory(data, elena.id);
    expect(hist.length).toBeGreaterThan(0);
    expect(hist.every((b) => b.customerId === elena.id)).toBe(true);
    const keys = hist.map((b) => `${b.date}${String(b.startHour).padStart(5, "0")}`);
    expect(keys).toEqual([...keys].sort().reverse());
  });
});

describe("rebookDefaults", () => {
  it("suggests the service, length and staff of their last booking", () => {
    const elena = byName("Elena Rossi");
    const last = customerHistory(data, elena.id).find((b) => b.status !== "cancelled")!;
    expect(rebookDefaults(data, elena.id)).toEqual({ serviceId: last.serviceId, hours: last.hours, employeeIds: last.employeeIds });
  });

  it("is null for someone who never booked", () => {
    expect(rebookDefaults({ ...data, bookings: [] }, byName("Elena Rossi").id)).toBeNull();
  });
});

describe("bookingPrice", () => {
  it("hourly services charge per hour, fixed ones per job", () => {
    const hourly = data.services.find((s) => s.pricing === "hourly")!;
    const fixed = data.services.find((s) => s.pricing === "fixed")!;
    expect(bookingPrice(hourly, 3)).toBe(hourly.price * 3);
    expect(bookingPrice(fixed, 3)).toBe(fixed.price);
  });
});
