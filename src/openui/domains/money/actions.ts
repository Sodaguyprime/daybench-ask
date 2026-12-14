import { z } from "zod/v4";
import { defineHandler, fail } from "../../define";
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
      if (!booking) return fail(store, "err.noBooking");
      const owed = store.owedFor(booking);
      if (owed <= 0) return fail(store, "err.nothingOwed");
      if (amount != null && amount > owed) return fail(store, "err.tooMuch");
      const paymentId = store.addPayment({ bookingId, amount: amount ?? owed, method: method ?? "cash", date: today });
      return { ok: true, undo: (ctx) => ctx.store.removePayment(paymentId) };
    },
  }),

  /** Adds an expense on or before today, under the books' own spelling of the category. */
  logExpense: defineHandler({
    schema: z.object({ category: z.string(), amount, date: z.string().refine(isIsoDate), note: z.string().nullish() }),
    run: ({ category, amount, date, note }, { store, today }) => {
      const known = matchCategory(store, category);
      if (!known) return fail(store, "err.noCategory");
      if (date > today) return fail(store, "err.futureDate");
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
      if (!booking) return fail(store, "err.noBooking");
      if (store.owedFor(booking) <= 0) return fail(store, "err.nothingOwed");
      if (!store.customers.find((c) => c.id === booking.customerId)?.phone.trim()) return fail(store, "err.noPhoneCustomer");
      return { ok: true };
    },
  }),
};
