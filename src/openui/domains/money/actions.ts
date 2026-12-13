import { z } from "zod/v4";
import { defineHandler } from "../../define";

export const moneyActions = {
  /** Records whatever is still owed on a completed booking as a cash payment today. */
  markPaid: defineHandler({
    schema: z.object({ bookingId: z.string() }),
    run: ({ bookingId }, { store, today }) => {
      const booking = store.bookings.find((b) => b.id === bookingId);
      if (!booking) return { ok: false, error: "No such booking" };
      const owed = store.owedFor(booking);
      if (owed <= 0) return { ok: false, error: "Nothing owed on this booking" };
      const paymentId = store.addPayment({ bookingId, amount: owed, method: "cash", date: today });
      return { ok: true, undo: (ctx) => ctx.store.removePayment(paymentId) };
    },
  }),
};
