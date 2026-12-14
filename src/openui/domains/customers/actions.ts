import { z } from "zod/v4";
import { findClash } from "@/lib/scheduling";
import { defineHandler } from "../../define";
import { bookingPrice } from "./queries";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const customerActions = {
  /** Books a customer again: one visit, priced like the booking form, refused if it double-books anyone. */
  rebookCustomer: defineHandler({
    schema: z.object({
      customerId: z.string(),
      serviceId: z.string(),
      date: z.string().regex(DATE),
      startHour: z.number(),
      hours: z.number().positive().max(12),
      employeeIds: z.array(z.string()),
    }),
    run: (p, { store, today }) => {
      const customer = store.customer(p.customerId);
      if (!customer) return { ok: false, error: "No such customer" };
      const service = store.service(p.serviceId);
      if (!service?.active) return { ok: false, error: "No such service" };
      if (p.employeeIds.some((id) => !store.employee(id))) return { ok: false, error: "No such staff member" };
      if (p.date < today) return { ok: false, error: "That date has passed" };
      const { dayStart, dayEnd } = store.settings;
      if (p.startHour < dayStart || p.startHour + p.hours > dayEnd) return { ok: false, error: "Outside working hours" };
      const clash = findClash(store.bookings, p);
      if (clash) {
        const who = clash.employeeId ? store.employee(clash.employeeId)?.name : "The team";
        return { ok: false, error: `${who} is busy then` };
      }
      const [id] = store.addBookings([
        {
          customerId: p.customerId,
          serviceId: p.serviceId,
          date: p.date,
          startHour: p.startHour,
          hours: p.hours,
          price: bookingPrice(service, p.hours),
          notes: "",
          employeeIds: p.employeeIds,
          seriesId: null,
        },
      ]);
      return { ok: true, undo: (ctx) => ctx.store.removeBooking(id) };
    },
  }),

  /** Adds a line to the customer's standing notes (shown on their card and the Customers page). */
  addCustomerNote: defineHandler({
    schema: z.object({ customerId: z.string(), note: z.string().trim().min(1).max(300) }),
    run: ({ customerId, note }, { store }) => {
      const customer = store.customer(customerId);
      if (!customer) return { ok: false, error: "No such customer" };
      const old = customer.notes;
      store.updateCustomer(customerId, { notes: old ? `${old}\n${note}` : note });
      return { ok: true, undo: (ctx) => ctx.store.updateCustomer(customerId, { notes: old }) };
    },
  }),
};
