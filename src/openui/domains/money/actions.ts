import { z } from "zod/v4";
import { defineHandler } from "../../define";
import { isIsoDate } from "../core/queries";
import { matchCategory } from "./queries";

/** Stored money: whole thousandths of the main unit, more than zero. */
const amount = z.number().int().positive();

export const moneyActions = {
  /**
   * Records a payment on a completed booking, dated today. Leave out the amount to pay everything
   * still owed; leave out the method for cash. Null counts as left out (D32).
   */
  markPaid: defineHandler({
    schema: z.object({ bookingId: z.string(), amount: amount.nullish(), method: z.enum(["cash", "transfer", "card"]).nullish() }),
    run: ({ bookingId, amount, method }, { store, today }) => {
      const booking = store.bookings.find((b) => b.id === bookingId);
      if (!booking) return { ok: false, error: "No such booking" };
      const owed = store.owedFor(booking);
      if (owed <= 0) return { ok: false, error: "Nothing owed on this booking" };
      if (amount != null && amount > owed) return { ok: false, error: "That's more than is owed" };
      const paymentId = store.addPayment({ bookingId, amount: amount ?? owed, method: method ?? "cash", date: today });
      return { ok: true, undo: (ctx) => ctx.store.removePayment(paymentId) };
    },
  }),

  /** Adds an expense on or before today, under the books' own spelling of the category. */
  logExpense: defineHandler({
    schema: z.object({ category: z.string(), amount, date: z.string().refine(isIsoDate), note: z.string().nullish() }),
    run: ({ category, amount, date, note }, { store, today }) => {
      const known = matchCategory(store, category);
      if (!known) return { ok: false, error: "No such expense category" };
      if (date > today) return { ok: false, error: "That date hasn't come yet" };
      const expenseId = store.addExpense({ category: known, amount, date, note: note ?? "" });
      return { ok: true, undo: (ctx) => ctx.store.removeExpense(expenseId) };
    },
  }),

  /**
   * Checks a payment reminder can go out. It's simulated: the button opens WhatsApp with the
   * text filled in, and this only confirms it for the toast. No data changes, so no undo.
   */
  sendPaymentReminder: defineHandler({
    schema: z.object({ bookingId: z.string() }),
    run: ({ bookingId }, { store }) => {
      const booking = store.bookings.find((b) => b.id === bookingId);
      if (!booking) return { ok: false, error: "No such booking" };
      if (store.owedFor(booking) <= 0) return { ok: false, error: "Nothing owed on this booking" };
      if (!store.customers.find((c) => c.id === booking.customerId)?.phone.trim()) return { ok: false, error: "No phone number for this customer" };
      return { ok: true };
    },
  }),
};
