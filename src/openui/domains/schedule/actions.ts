import { z } from "zod/v4";
import { findClash } from "@/lib/scheduling";
import type { ActionContext } from "../../define";
import { defineHandler } from "../../define";
import { isIsoDate } from "../core/queries";
import { closedReason } from "./queries";

const id = z.string();
const date = z.string().refine(isIsoDate);
const hour = z.number().min(0).max(24);

/** Why a job can't go in this slot, or null when it can. */
function slotProblem(
  { store, today }: ActionContext,
  slot: { date: string; startHour: number; hours: number; employeeIds: string[] },
  ignoreId?: string,
): string | null {
  if (slot.date < today) return "That day has already passed";
  const closed = closedReason(store, slot.date);
  if (closed) return closed === "dayOff" ? "The business is closed that day" : "That isn't a working day";
  if (slot.startHour < store.settings.dayStart || slot.startHour + slot.hours > store.settings.dayEnd) {
    return "That's outside working hours";
  }
  const clash = findClash(store.bookings, slot, ignoreId);
  if (!clash) return null;
  const who = clash.employeeId ? store.employees.find((e) => e.id === clash.employeeId)?.name : "The team";
  const customer = store.customers.find((c) => c.id === clash.booking.customerId)?.name ?? "another customer";
  return `${who} is already booked with ${customer} then`;
}

export const scheduleActions = {
  /** Moves a scheduled job to another day and/or time, with the same staff. */
  rescheduleJob: defineHandler({
    schema: z.object({ bookingId: id, date, startHour: hour }),
    run: ({ bookingId, date, startHour }, ctx) => {
      const job = ctx.store.bookings.find((b) => b.id === bookingId);
      if (!job) return { ok: false, error: "No such job" };
      if (job.status !== "scheduled") return { ok: false, error: `That job is ${job.status}` };
      const problem = slotProblem(ctx, { date, startHour, hours: job.hours, employeeIds: job.employeeIds }, job.id);
      if (problem) return { ok: false, error: problem };
      ctx.store.updateBooking(bookingId, { date, startHour });
      const was = { date: job.date, startHour: job.startHour };
      return { ok: true, undo: (fresh) => fresh.store.updateBooking(bookingId, was) };
    },
  }),

  /** Cancels one scheduled visit (not the rest of its series). */
  cancelJob: defineHandler({
    schema: z.object({ bookingId: id }),
    run: ({ bookingId }, { store }) => {
      const job = store.bookings.find((b) => b.id === bookingId);
      if (!job) return { ok: false, error: "No such job" };
      if (job.status !== "scheduled") return { ok: false, error: `That job is already ${job.status}` };
      store.setBookingStatus(bookingId, "cancelled");
      return { ok: true, undo: (fresh) => fresh.store.setBookingStatus(bookingId, "scheduled") };
    },
  }),

  /** Marks a job done on or after its day. Payment is separate, so it then shows as owed. */
  completeJob: defineHandler({
    schema: z.object({ bookingId: id }),
    run: ({ bookingId }, { store, today }) => {
      const job = store.bookings.find((b) => b.id === bookingId);
      if (!job) return { ok: false, error: "No such job" };
      if (job.status !== "scheduled") return { ok: false, error: `That job is already ${job.status}` };
      if (job.date > today) return { ok: false, error: "That job hasn't happened yet" };
      store.setBookingStatus(bookingId, "completed");
      return { ok: true, undo: (fresh) => fresh.store.setBookingStatus(bookingId, "scheduled") };
    },
  }),

  /** Books a customer into a free slot for one staff member, for the service's minimum hours. */
  assignJob: defineHandler({
    schema: z.object({ employeeId: id, customerId: id, serviceId: id, date, startHour: hour }),
    run: ({ employeeId, customerId, serviceId, date, startHour }, ctx) => {
      const { store } = ctx;
      if (!store.employees.some((e) => e.id === employeeId)) return { ok: false, error: "No such staff member" };
      if (!store.customers.some((c) => c.id === customerId)) return { ok: false, error: "No such customer" };
      const service = store.services.find((s) => s.id === serviceId && s.active);
      if (!service) return { ok: false, error: "No such service" };
      const hours = service.minHours;
      const problem = slotProblem(ctx, { date, startHour, hours, employeeIds: [employeeId] });
      if (problem) return { ok: false, error: problem };
      const price = service.pricing === "fixed" ? service.price : service.price * hours;
      const [bookingId] = store.addBookings([{ customerId, serviceId, date, startHour, hours, price, notes: "", employeeIds: [employeeId], seriesId: null }]);
      return { ok: true, undo: (fresh) => fresh.store.removeBooking(bookingId) };
    },
  }),
};
