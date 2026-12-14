import { describe, expect, it, vi } from "vitest";
import { demoData } from "@/lib/demo";
import type { Booking, Customer } from "@/lib/types";
import { dispatch, type ActionContext } from "../../../actions";

const TODAY = "2026-12-12"; // a Saturday; the demo leaves the AC technician free next Thursday (12-17) afternoon
const THURSDAY = "2026-12-17";

/** A store double over the real demo data: same reads as the app, writes that really apply. */
function fakeStore() {
  const data = demoData(TODAY);
  const store = {
    ...data,
    get bookings() {
      return data.bookings;
    },
    get customers() {
      return data.customers;
    },
    customer: (id: string) => data.customers.find((c) => c.id === id),
    service: (id: string) => data.services.find((s) => s.id === id),
    employee: (id: string) => data.employees.find((e) => e.id === id),
    addBookings: vi.fn((bs: Omit<Booking, "id" | "status">[]) => {
      const created = bs.map((b, i) => ({ ...b, id: `new${i}`, status: "scheduled" as const }));
      data.bookings = [...data.bookings, ...created];
      return created.map((b) => b.id);
    }),
    removeBooking: vi.fn((id: string) => {
      data.bookings = data.bookings.filter((b) => b.id !== id);
    }),
    updateCustomer: vi.fn((id: string, patch: Partial<Customer>) => {
      data.customers = data.customers.map((c) => (c.id === id ? { ...c, ...patch } : c));
    }),
  };
  const ctx = { store, today: TODAY } as unknown as ActionContext;
  const elena = data.customers.find((c) => c.name === "Elena Rossi")!;
  const ravi = data.employees.find((e) => e.name === "Ravi Patel")!;
  const ac = data.services.find((s) => s.name === "AC servicing")!;
  return { store, ctx, elena, ravi, ac };
}

describe("rebookCustomer", () => {
  it("books the customer into a free slot at the service's price, and undo removes it", () => {
    const { store, ctx, elena, ravi, ac } = fakeStore();
    const before = store.bookings.length;
    const result = dispatch(
      "rebookCustomer",
      { customerId: elena.id, serviceId: ac.id, date: THURSDAY, startHour: 14, hours: 2, employeeIds: [ravi.id] },
      ctx,
    );
    expect(result.ok).toBe(true);
    const price = ac.pricing === "fixed" ? ac.price : ac.price * 2;
    expect(store.addBookings).toHaveBeenCalledWith([
      {
        customerId: elena.id,
        serviceId: ac.id,
        date: THURSDAY,
        startHour: 14,
        hours: 2,
        price,
        notes: "",
        employeeIds: [ravi.id],
        seriesId: null,
      },
    ]);
    expect(store.bookings).toHaveLength(before + 1);
    if (result.ok) result.undo!(ctx);
    expect(store.bookings).toHaveLength(before);
  });

  it("refuses a slot that double-books the staff member, naming who", () => {
    const { store, ctx, elena, ac } = fakeStore();
    const taken = store.bookings.find((b) => b.status === "scheduled" && b.date > TODAY && b.employeeIds.length === 1)!;
    const result = dispatch(
      "rebookCustomer",
      { customerId: elena.id, serviceId: ac.id, date: taken.date, startHour: taken.startHour, hours: 1, employeeIds: taken.employeeIds },
      ctx,
    );
    expect(result).toEqual({ ok: false, error: expect.stringContaining(store.employee(taken.employeeIds[0])!.name) });
    expect(store.addBookings).not.toHaveBeenCalled();
  });

  it.each([
    ["a past date", { date: "2026-12-01" }],
    ["a malformed date", { date: "next thursday" }],
    ["before opening", { startHour: 5 }],
    ["running past closing", { startHour: 17, hours: 4 }],
    ["an unknown customer", { customerId: "nope" }],
    ["an unknown service", { serviceId: "nope" }],
    ["an unknown staff member", { employeeIds: ["nope"] }],
    ["zero hours", { hours: 0 }],
  ])("changes nothing for %s", (_, patch) => {
    const { store, ctx, elena, ravi, ac } = fakeStore();
    const payload = { customerId: elena.id, serviceId: ac.id, date: THURSDAY, startHour: 14, hours: 2, employeeIds: [ravi.id], ...patch };
    expect(dispatch("rebookCustomer", payload, ctx).ok).toBe(false);
    expect(store.addBookings).not.toHaveBeenCalled();
  });
});

describe("addCustomerNote", () => {
  it("adds the note under any existing notes, and undo restores them", () => {
    const { store, ctx, elena } = fakeStore();
    const old = elena.notes;
    const result = dispatch("addCustomerNote", { customerId: elena.id, note: "  Has a new puppy  " }, ctx);
    expect(result.ok).toBe(true);
    expect(store.customer(elena.id)!.notes).toBe(old ? `${old}\nHas a new puppy` : "Has a new puppy");
    if (result.ok) result.undo!(ctx);
    expect(store.customer(elena.id)!.notes).toBe(old);
  });

  it("changes nothing for a blank note or an unknown customer", () => {
    const { store, ctx, elena } = fakeStore();
    expect(dispatch("addCustomerNote", { customerId: elena.id, note: "   " }, ctx).ok).toBe(false);
    expect(dispatch("addCustomerNote", { customerId: "nope", note: "Hi" }, ctx).ok).toBe(false);
    expect(store.updateCustomer).not.toHaveBeenCalled();
  });
});
