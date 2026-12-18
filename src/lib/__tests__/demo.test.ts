import { describe, expect, it } from "vitest";
import { addDays, parseDate } from "../format";
import { demoData, loadDemo, resetDemo, saveDemo } from "../demo";

/** A stand-in for localStorage. */
function memoryStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}

describe("demo saved in the browser", () => {
  it("starts with the sample business on a first visit", () => {
    expect(loadDemo(memoryStorage(), TODAY)).toEqual(demoData(TODAY));
  });

  it("keeps the visitor's changes across a reload", () => {
    const storage = memoryStorage();
    const d = loadDemo(storage, TODAY);
    saveDemo(storage, { ...d, settings: { ...d.settings, businessName: "My Test Co" } });
    expect(loadDemo(storage, TODAY).settings.businessName).toBe("My Test Co");
  });

  it("brings the sample business back after a reset", () => {
    const storage = memoryStorage();
    const d = loadDemo(storage, TODAY);
    saveDemo(storage, { ...d, customers: [] });
    resetDemo(storage);
    expect(loadDemo(storage, TODAY)).toEqual(demoData(TODAY));
  });

  it("shows a copy saved in Arabic with the sample's text in Arabic", () => {
    const storage = memoryStorage();
    const d = demoData(TODAY);
    saveDemo(storage, { ...d, settings: { ...d.settings, lang: "ar" } });
    expect(loadDemo(storage, TODAY).employees[3].name).toBe("رافي باتيل");
  });

  it("falls back to the sample business when the saved copy is unreadable", () => {
    const storage = memoryStorage();
    storage.setItem("daybench-ask-demo-v1", "{not json");
    expect(loadDemo(storage, TODAY)).toEqual(demoData(TODAY));
  });
});

const TODAY = "2026-11-29";

describe("demoData", () => {
  const d = demoData(TODAY);

  it("builds a business with history behind today and jobs ahead of it", () => {
    expect(d.customers.length).toBeGreaterThan(5);
    expect(d.employees.length).toBeGreaterThan(1);
    expect(d.services.length).toBeGreaterThan(2);
    expect(d.bookings.some((b) => b.date < addDays(TODAY, -90))).toBe(true);
    expect(d.bookings.some((b) => b.date > TODAY && b.status === "scheduled")).toBe(true);
    expect(d.expenses.length).toBeGreaterThan(0);
  });

  it("fills the calendar through the end of next month", () => {
    // TODAY is Nov 29, so December must be booked to its last working week.
    const lastWeek = ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31"];
    expect(d.bookings.some((b) => lastWeek.includes(b.date) && b.status === "scheduled")).toBe(true);
    // ...and every working week between now and then has jobs on it.
    for (let monday = "2026-11-30"; monday <= "2026-12-28"; monday = addDays(monday, 7)) {
      const week = [0, 1, 2, 3, 4].map((i) => addDays(monday, i));
      expect(d.bookings.filter((b) => week.includes(b.date)).length, `week of ${monday}`).toBeGreaterThan(5);
    }
  });

  it("only marks past jobs as done, and leaves future jobs scheduled", () => {
    for (const b of d.bookings) {
      if (b.date > TODAY) expect(b.status).toBe("scheduled");
      if (b.date < TODAY) expect(b.status).not.toBe("scheduled");
    }
  });

  it("points every reference at a record that exists", () => {
    const ids = (xs: { id: string }[]) => new Set(xs.map((x) => x.id));
    const customers = ids(d.customers);
    const services = ids(d.services);
    const employees = ids(d.employees);
    const bookings = ids(d.bookings);
    for (const b of d.bookings) {
      expect(customers.has(b.customerId)).toBe(true);
      expect(services.has(b.serviceId)).toBe(true);
      for (const e of b.employeeIds) expect(employees.has(e)).toBe(true);
    }
    for (const p of d.payments) expect(bookings.has(p.bookingId)).toBe(true);
    for (const doc of d.documents) expect(employees.has(doc.employeeId)).toBe(true);
  });

  it("never takes more money for a job than its price, and nothing in the future", () => {
    const price = new Map(d.bookings.map((b) => [b.id, b.price]));
    const paid = new Map<string, number>();
    for (const p of d.payments) paid.set(p.bookingId, (paid.get(p.bookingId) ?? 0) + p.amount);
    for (const [id, amount] of paid) expect(amount).toBeLessThanOrEqual(price.get(id)!);
    for (const p of d.payments) expect(p.date <= TODAY).toBe(true);
    for (const e of d.expenses) expect(e.date <= TODAY).toBe(true);
  });

  it("shows staff documents in every state: expired, expiring soon and valid", () => {
    const warn = addDays(TODAY, d.settings.docWarnDays);
    expect(d.documents.some((x) => x.expiry < TODAY)).toBe(true);
    expect(d.documents.some((x) => x.expiry >= TODAY && x.expiry <= warn)).toBe(true);
    expect(d.documents.some((x) => x.expiry > warn)).toBe(true);
  });

  it("gives the same data for the same day, and moves with the date", () => {
    expect(demoData(TODAY)).toEqual(d);
    const later = demoData(addDays(TODAY, 7));
    expect(later.bookings.some((b) => b.date > addDays(TODAY, 7))).toBe(true);
  });
});

// The moments the demo video and the suggested questions rely on.
describe("Brightside story moments", () => {
  const d = demoData(TODAY);
  const paid = (id: string) => d.payments.filter((p) => p.bookingId === id).reduce((s, p) => s + p.amount, 0);

  it("is Brightside Home Services, priced in US dollars", () => {
    expect(d.settings.businessName).toBe("Brightside Home Services");
    expect(d.settings.currency).toBe("USD");
    expect(d.employees).toHaveLength(5);
    expect(d.customers.length).toBeGreaterThanOrEqual(35);
  });

  it("has a regular customer who hasn't booked in about 70 days", () => {
    const lastVisit = (customerId: string) =>
      d.bookings.filter((b) => b.customerId === customerId && b.status !== "cancelled").map((b) => b.date).sort().at(-1);
    const lapsed = d.customers.filter((c) => {
      const last = lastVisit(c.id);
      return last !== undefined && last <= addDays(TODAY, -65) && last >= addDays(TODAY, -80);
    });
    expect(lapsed.length).toBeGreaterThanOrEqual(1);
    for (const c of lapsed) expect(d.bookings.filter((b) => b.customerId === c.id).length).toBeGreaterThanOrEqual(3);
  });

  it("has exactly two unpaid jobs and one part-paid job, all recent", () => {
    const done = d.bookings.filter((b) => b.status === "completed");
    const unpaid = done.filter((b) => paid(b.id) === 0);
    const partial = done.filter((b) => paid(b.id) > 0 && paid(b.id) < b.price);
    expect(unpaid).toHaveLength(2);
    expect(partial).toHaveLength(1);
    for (const b of [...unpaid, ...partial]) expect(b.date >= addDays(TODAY, -14)).toBe(true);
  });

  it("has one expired visa and one visa expiring in 9 days", () => {
    const visas = d.documents.filter((x) => x.type === "visa");
    expect(visas.filter((x) => x.expiry < TODAY)).toHaveLength(1);
    expect(visas.some((x) => x.expiry === addDays(TODAY, 9))).toBe(true);
  });

  it("leaves the AC technician free next Thursday afternoon", () => {
    let thu = addDays(TODAY, 1);
    while (parseDate(thu).getDay() !== 4) thu = addDays(thu, 1);
    const tech = d.employees.find((e) => e.role === "AC technician")!;
    const jobs = d.bookings.filter((b) => b.date === thu && b.employeeIds.includes(tech.id) && b.status !== "cancelled");
    for (const b of jobs) expect(b.startHour + b.hours).toBeLessThanOrEqual(12);
  });

  it("works Monday to Friday", () => {
    for (const b of d.bookings) expect([0, 6]).not.toContain(parseDate(b.date).getDay());
  });
});
