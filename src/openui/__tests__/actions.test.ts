import { describe, expect, it, vi } from "vitest";
import { demoData } from "@/lib/demo";
import type { Booking, Payment } from "@/lib/types";
import { dispatch, type ActionContext } from "../actions";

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
    paidFor,
    owedFor: (b: Booking) => (b.status === "completed" ? Math.max(0, b.price - paidFor(b.id)) : 0),
    addPayment: vi.fn((p: Omit<Payment, "id">) => {
      data.payments = [...data.payments, { ...p, id: "new" }];
      return "new";
    }),
    removePayment: vi.fn((id: string) => {
      data.payments = data.payments.filter((p) => p.id !== id);
    }),
  };
  return { store, ctx: { store, today: TODAY } as unknown as ActionContext };
}

describe("dispatch", () => {
  it("markPaid records the full amount owed on that booking, dated today", () => {
    const { store, ctx } = fakeStore();
    const unpaid = store.bookings.find((b) => store.owedFor(b) > 0 && store.paidFor(b.id) === 0)!;
    const result = dispatch("markPaid", { bookingId: unpaid.id }, ctx);
    expect(result.ok).toBe(true);
    expect(store.addPayment).toHaveBeenCalledWith({ bookingId: unpaid.id, amount: unpaid.price, method: "cash", date: TODAY });
  });

  it("markPaid on a part-paid booking records only what's left", () => {
    const { store, ctx } = fakeStore();
    const part = store.bookings.find((b) => store.owedFor(b) > 0 && store.paidFor(b.id) > 0)!;
    const left = store.owedFor(part);
    dispatch("markPaid", { bookingId: part.id }, ctx);
    expect(store.addPayment).toHaveBeenCalledWith(expect.objectContaining({ amount: left }));
  });

  it("refuses an unknown booking, a paid booking, or a bad payload, and changes nothing", () => {
    const { store, ctx } = fakeStore();
    const paid = store.bookings.find((b) => b.status === "completed" && store.owedFor(b) === 0)!;
    expect(dispatch("markPaid", { bookingId: "nope" }, ctx).ok).toBe(false);
    expect(dispatch("markPaid", { bookingId: paid.id }, ctx).ok).toBe(false);
    expect(dispatch("markPaid", { bookingId: 42 }, ctx).ok).toBe(false);
    expect(dispatch("markPaid", null, ctx).ok).toBe(false);
    expect(store.addPayment).not.toHaveBeenCalled();
  });

  it("markPaid can be undone: the payment it added is removed and the booking is owed again", () => {
    const { store, ctx } = fakeStore();
    const unpaid = store.bookings.find((b) => store.owedFor(b) > 0)!;
    const owed = store.owedFor(unpaid);
    const before = store.payments;
    const result = dispatch("markPaid", { bookingId: unpaid.id }, ctx);
    expect(store.owedFor(unpaid)).toBe(0);
    if (!result.ok || !result.undo) throw new Error("expected an undo");
    result.undo(ctx);
    expect(store.removePayment).toHaveBeenCalledWith("new");
    expect(store.owedFor(unpaid)).toBe(owed);
    expect(store.payments).toEqual(before);
  });

  it("refuses an action nobody registered", () => {
    const { ctx } = fakeStore();
    expect(dispatch("deleteEverything", {}, ctx)).toEqual({ ok: false, error: "Unknown action: deleteEverything" });
  });

  it("explains a refusal in the app's language", () => {
    const { store, ctx } = fakeStore();
    store.settings = { ...store.settings, lang: "ar" };
    expect(dispatch("markPaid", { bookingId: "nope" }, ctx)).toEqual({ ok: false, error: "لا يوجد هذا الحجز" });
  });
});
