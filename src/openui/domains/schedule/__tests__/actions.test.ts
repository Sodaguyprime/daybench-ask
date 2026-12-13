import { describe, expect, it, vi } from "vitest";
import { demoData } from "@/lib/demo";
import { addDays } from "@/lib/format";
import { dispatch, type ActionContext } from "@/openui/actions";

const TODAY = "2026-12-12"; // a Saturday
const TUESDAY = "2026-12-15";
const NEXT_THURSDAY = "2026-12-17"; // the AC technician is free after 12
const DAY_OFF = addDays(TODAY, 9);

/** A store double over the real demo data: same reads as the app, recorded writes. */
function fakeStore() {
  const data = demoData(TODAY);
  const store = {
    ...data,
    updateBooking: vi.fn(),
    setBookingStatus: vi.fn(),
    addBookings: vi.fn((bs: unknown[]) => bs.map((_, i) => `new-${i}`)),
    removeBooking: vi.fn(),
  };
  const ctx = { store, today: TODAY } as unknown as ActionContext;
  const writes = () => [store.updateBooking, store.setBookingStatus, store.addBookings].flatMap((f) => f.mock.calls);
  return { store, ctx, writes };
}

const ravi = (store: ReturnType<typeof fakeStore>["store"]) => store.employees[3].id;

describe("rescheduleJob", () => {
  it("moves a scheduled job to a free time, keeping its staff", () => {
    const { store, ctx } = fakeStore();
    const job = store.bookings.find((b) => b.status === "scheduled" && b.employeeIds.includes(ravi(store)) && b.date === TUESDAY)!;
    expect(dispatch("rescheduleJob", { bookingId: job.id, date: NEXT_THURSDAY, startHour: 13 }, ctx)).toMatchObject({ ok: true });
    expect(store.updateBooking).toHaveBeenCalledWith(job.id, { date: NEXT_THURSDAY, startHour: 13 });
  });

  it("refuses a time that double-books the staff, and says who it clashes with", () => {
    const { store, ctx, writes } = fakeStore();
    const [a, b] = store.bookings.filter((x) => x.status === "scheduled" && x.date === TUESDAY && x.employeeIds.includes(ravi(store)));
    const result = dispatch("rescheduleJob", { bookingId: a.id, date: TUESDAY, startHour: b.startHour }, ctx);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toContain(store.customers.find((c) => c.id === b.customerId)!.name);
    expect(writes()).toHaveLength(0);
  });

  it("refuses closed days, the past, hours outside opening, done jobs, unknown jobs and bad payloads", () => {
    const { store, ctx, writes } = fakeStore();
    const job = store.bookings.find((b) => b.status === "scheduled" && b.date === TUESDAY)!;
    const done = store.bookings.find((b) => b.status === "completed")!;
    const bad = [
      { bookingId: job.id, date: DAY_OFF, startHour: 9 },
      { bookingId: job.id, date: "2026-12-19", startHour: 9 }, // Saturday
      { bookingId: job.id, date: addDays(TODAY, -3), startHour: 9 },
      { bookingId: job.id, date: NEXT_THURSDAY, startHour: 17.5 },
      { bookingId: job.id, date: NEXT_THURSDAY, startHour: 6 },
      { bookingId: done.id, date: NEXT_THURSDAY, startHour: 13 },
      { bookingId: "nope", date: NEXT_THURSDAY, startHour: 13 },
      { bookingId: job.id, date: "Friday", startHour: 13 },
      { bookingId: job.id, date: NEXT_THURSDAY },
    ];
    for (const payload of bad) expect(dispatch("rescheduleJob", payload, ctx).ok, JSON.stringify(payload)).toBe(false);
    expect(writes()).toHaveLength(0);
  });
});

describe("cancelJob and completeJob", () => {
  it("cancelJob cancels one scheduled visit", () => {
    const { store, ctx } = fakeStore();
    const job = store.bookings.find((b) => b.status === "scheduled")!;
    expect(dispatch("cancelJob", { bookingId: job.id }, ctx)).toMatchObject({ ok: true });
    expect(store.setBookingStatus).toHaveBeenCalledWith(job.id, "cancelled");
  });

  it("completeJob marks a job done once its day has come, without recording a payment", () => {
    const { store, ctx } = fakeStore();
    const due = { ...store.bookings.find((b) => b.status === "scheduled")!, id: "due", date: TODAY };
    store.bookings.push(due);
    expect(dispatch("completeJob", { bookingId: "due" }, ctx)).toMatchObject({ ok: true });
    expect(store.setBookingStatus).toHaveBeenCalledWith("due", "completed");
  });

  it("refuses jobs that aren't scheduled, future jobs for completeJob, unknown ids and bad payloads", () => {
    const { store, ctx, writes } = fakeStore();
    const future = store.bookings.find((b) => b.status === "scheduled" && b.date > TODAY)!;
    const done = store.bookings.find((b) => b.status === "completed")!;
    const cancelled = store.bookings.find((b) => b.status === "cancelled")!;
    for (const action of ["cancelJob", "completeJob"]) {
      expect(dispatch(action, { bookingId: done.id }, ctx).ok).toBe(false);
      expect(dispatch(action, { bookingId: cancelled.id }, ctx).ok).toBe(false);
      expect(dispatch(action, { bookingId: "nope" }, ctx).ok).toBe(false);
      expect(dispatch(action, {}, ctx).ok).toBe(false);
    }
    expect(dispatch("completeJob", { bookingId: future.id }, ctx).ok).toBe(false);
    expect(writes()).toHaveLength(0);
  });
});

describe("assignJob", () => {
  it("books a customer into a free slot for one staff member, priced from the service", () => {
    const { store, ctx } = fakeStore();
    const ac = store.services.find((s) => s.name === "AC servicing")!;
    const customer = store.customers[3];
    const payload = { employeeId: ravi(store), customerId: customer.id, serviceId: ac.id, date: NEXT_THURSDAY, startHour: 13 };
    expect(dispatch("assignJob", payload, ctx)).toMatchObject({ ok: true });
    expect(store.addBookings).toHaveBeenCalledWith([
      { customerId: customer.id, serviceId: ac.id, date: NEXT_THURSDAY, startHour: 13, hours: ac.minHours, price: ac.price, notes: "", employeeIds: [ravi(store)], seriesId: null },
    ]);
  });

  it("prices an hourly service by its minimum hours", () => {
    const { store, ctx } = fakeStore();
    const deep = store.services.find((s) => s.name === "Deep cleaning")!;
    dispatch("assignJob", { employeeId: ravi(store), customerId: store.customers[0].id, serviceId: deep.id, date: NEXT_THURSDAY, startHour: 13 }, ctx);
    expect(store.addBookings).toHaveBeenCalledWith([expect.objectContaining({ hours: deep.minHours, price: deep.price * deep.minHours })]);
  });

  it("refuses a busy slot, a closed day, unknown people or services, and bad payloads", () => {
    const { store, ctx, writes } = fakeStore();
    const ok = { employeeId: ravi(store), customerId: store.customers[0].id, serviceId: store.services[2].id, date: NEXT_THURSDAY, startHour: 13 };
    const busy = store.bookings.find((b) => b.status === "scheduled" && b.employeeIds.includes(ravi(store)))!;
    const bad = [
      { ...ok, date: busy.date, startHour: busy.startHour },
      { ...ok, date: DAY_OFF },
      { ...ok, employeeId: "nope" },
      { ...ok, customerId: "nope" },
      { ...ok, serviceId: "nope" },
      { ...ok, startHour: "13" },
    ];
    for (const payload of bad) expect(dispatch("assignJob", payload, ctx).ok, JSON.stringify(payload)).toBe(false);
    expect(writes()).toHaveLength(0);
  });
});

describe("undo", () => {
  /** Runs an action, then its undo with a fresh context, as the toast does. */
  function runThenUndo(action: string, payload: (s: ReturnType<typeof fakeStore>["store"]) => object) {
    const { store, ctx } = fakeStore();
    const result = dispatch(action, payload(store), ctx);
    if (!result.ok || !result.undo) throw new Error(`${action} gave no undo`);
    const fresh = fakeStore();
    result.undo(fresh.ctx);
    return { store, fresh: fresh.store };
  }
  const scheduled = (s: ReturnType<typeof fakeStore>["store"]) => s.bookings.find((b) => b.status === "scheduled" && b.date === TUESDAY && b.employeeIds.includes(ravi(s)))!;

  it("rescheduleJob's undo puts the job back where it was", () => {
    const { store, fresh } = runThenUndo("rescheduleJob", (s) => ({ bookingId: scheduled(s).id, date: NEXT_THURSDAY, startHour: 13 }));
    const job = scheduled(store);
    expect(fresh.updateBooking).toHaveBeenCalledWith(job.id, { date: job.date, startHour: job.startHour });
  });

  it("cancelJob's and completeJob's undo set the job back to scheduled", () => {
    const c = runThenUndo("cancelJob", (s) => ({ bookingId: scheduled(s).id }));
    expect(c.fresh.setBookingStatus).toHaveBeenCalledWith(scheduled(c.store).id, "scheduled");
    const { store, ctx } = fakeStore();
    store.bookings.push({ ...scheduled(store), id: "due", date: TODAY });
    const done = dispatch("completeJob", { bookingId: "due" }, ctx);
    const fresh = fakeStore();
    if (done.ok) done.undo?.(fresh.ctx);
    expect(fresh.store.setBookingStatus).toHaveBeenCalledWith("due", "scheduled");
  });

  it("assignJob's undo removes the booking it made", () => {
    const { fresh } = runThenUndo("assignJob", (s) => ({ employeeId: ravi(s), customerId: s.customers[0].id, serviceId: s.services[2].id, date: NEXT_THURSDAY, startHour: 13 }));
    expect(fresh.removeBooking).toHaveBeenCalledWith("new-0");
  });
});
