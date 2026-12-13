import { describe, expect, it, vi } from "vitest";
import { demoData } from "@/lib/demo";
import type { Booking, Expense, Payment } from "@/lib/types";
import { dispatch, type ActionContext } from "@/openui/actions";

const TODAY = "2026-12-12";

/** A store double over the real demo data: same reads as the app, recorded writes that really apply. */
function fakeStore() {
  const data = demoData(TODAY);
  const paidFor = (id: string) => data.payments.filter((p) => p.bookingId === id).reduce((s, p) => s + p.amount, 0);
  const store = {
    ...data,
    get payments() {
      return data.payments;
    },
    get expenses() {
      return data.expenses;
    },
    paidFor,
    owedFor: (b: Booking) => (b.status === "completed" ? Math.max(0, b.price - paidFor(b.id)) : 0),
    addPayment: vi.fn((p: Omit<Payment, "id">) => {
      data.payments = [...data.payments, { ...p, id: "new-payment" }];
      return "new-payment";
    }),
    removePayment: vi.fn(),
    addExpense: vi.fn((e: Omit<Expense, "id">) => {
      data.expenses = [...data.expenses, { ...e, id: "new-expense" }];
      return "new-expense";
    }),
    removeExpense: vi.fn(),
  };
  const ctx = { store, today: TODAY } as unknown as ActionContext;
  const writes = () => [...store.addPayment.mock.calls, ...store.addExpense.mock.calls];
  return { store, ctx, writes };
}

const unpaid = (s: ReturnType<typeof fakeStore>["store"]) => s.bookings.find((b) => s.owedFor(b) > 0 && s.paidFor(b.id) === 0)!;

describe("markPaid, partial and by method", () => {
  it("records part of what's owed, by the method given", () => {
    const { store, ctx } = fakeStore();
    const job = unpaid(store);
    expect(dispatch("markPaid", { bookingId: job.id, amount: 50_000, method: "transfer" }, ctx)).toMatchObject({ ok: true });
    expect(store.addPayment).toHaveBeenCalledWith({ bookingId: job.id, amount: 50_000, method: "transfer", date: TODAY });
  });

  it("treats null amount and method as left out: the full amount, in cash (D32)", () => {
    const { store, ctx } = fakeStore();
    const job = unpaid(store);
    dispatch("markPaid", { bookingId: job.id, amount: null, method: null }, ctx);
    expect(store.addPayment).toHaveBeenCalledWith(expect.objectContaining({ amount: job.price, method: "cash" }));
  });

  it("refuses more than is owed, zero, fractions of the smallest unit, and unknown methods", () => {
    const { store, ctx, writes } = fakeStore();
    const job = unpaid(store);
    for (const extra of [{ amount: job.price + 1 }, { amount: 0 }, { amount: 1.5 }, { method: "cheque" }]) {
      expect(dispatch("markPaid", { bookingId: job.id, ...extra }, ctx).ok, JSON.stringify(extra)).toBe(false);
    }
    expect(writes()).toHaveLength(0);
  });
});

describe("logExpense", () => {
  it("adds an expense under the books' own spelling of the category, and undo removes it", () => {
    const { store, ctx } = fakeStore();
    const result = dispatch("logExpense", { category: "fuel", amount: 40_000, date: TODAY, note: "Top-up" }, ctx);
    expect(store.addExpense).toHaveBeenCalledWith({ category: "Fuel", amount: 40_000, date: TODAY, note: "Top-up" });
    if (!result.ok || !result.undo) throw new Error("no undo");
    const fresh = fakeStore();
    result.undo(fresh.ctx);
    expect(fresh.store.removeExpense).toHaveBeenCalledWith("new-expense");
  });

  it("refuses an unknown category, a future date, a bad amount or a bad payload", () => {
    const { ctx, writes } = fakeStore();
    const ok = { category: "Fuel", amount: 40_000, date: TODAY, note: "" };
    for (const bad of [{ ...ok, category: "Lunch" }, { ...ok, date: "2026-12-13" }, { ...ok, amount: -5 }, { ...ok, amount: 0 }, { ...ok, date: "today" }, { category: "Fuel" }]) {
      expect(dispatch("logExpense", bad, ctx).ok, JSON.stringify(bad)).toBe(false);
    }
    expect(writes()).toHaveLength(0);
  });
});

describe("sendPaymentReminder", () => {
  it("is allowed for a job that's owed and changes no data, so there's nothing to undo", () => {
    const { store, ctx, writes } = fakeStore();
    const result = dispatch("sendPaymentReminder", { bookingId: unpaid(store).id }, ctx);
    expect(result).toEqual({ ok: true });
    expect(writes()).toHaveLength(0);
  });

  it("refuses a paid job, an unknown job, or a customer with no phone", () => {
    const { store, ctx } = fakeStore();
    const paid = store.bookings.find((b) => b.status === "completed" && store.owedFor(b) === 0)!;
    expect(dispatch("sendPaymentReminder", { bookingId: paid.id }, ctx).ok).toBe(false);
    expect(dispatch("sendPaymentReminder", { bookingId: "nope" }, ctx).ok).toBe(false);
    const job = unpaid(store);
    store.customers = store.customers.map((c) => (c.id === job.customerId ? { ...c, phone: "" } : c));
    expect(dispatch("sendPaymentReminder", { bookingId: job.id }, ctx).ok).toBe(false);
  });
});
