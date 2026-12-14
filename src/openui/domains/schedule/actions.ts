import { z } from "zod/v4";
import { findClash } from "@/lib/scheduling";
import type { ActionContext } from "../../define";
import { defineHandler, fail } from "../../define";
import { translate } from "@/lib/i18n";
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
  const t = (key: Parameters<typeof translate>[1], vars?: Record<string, string>) => translate(store.settings.lang, key, vars);
  if (slot.date < today) return t("err.pastDay");
  const closed = closedReason(store, slot.date);
  if (closed) return t(closed === "dayOff" ? "err.closedDay" : "err.notWorkingDay");
  if (slot.startHour < store.settings.dayStart || slot.startHour + slot.hours > store.settings.dayEnd) {
    return t("err.outsideHours");
  }
  const clash = findClash(store.bookings, slot, ignoreId);
  if (!clash) return null;
  const who = (clash.employeeId && store.employees.find((e) => e.id === clash.employeeId)?.name) || t("err.theTeam");
  const customer = store.customers.find((c) => c.id === clash.booking.customerId)?.name ?? t("err.anotherCustomer");
  return t("err.clash", { who, customer });
}

export const scheduleActions = {
  /** Moves a scheduled job to another day and/or time, with the same staff. */
  rescheduleJob: defineHandler({
    schema: z.object({ bookingId: id, date, startHour: hour }),
    run: ({ bookingId, date, startHour }, ctx) => {
      const { store } = ctx;
      const job = store.bookings.find((b) => b.id === bookingId);
      if (!job) return fail(store, "err.noJob");
      if (job.status !== "scheduled") return fail(store, "err.jobIs", { status: translate(store.settings.lang, `status.${job.status}`).toLowerCase() });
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
      if (!job) return fail(store, "err.noJob");
      if (job.status !== "scheduled") return fail(store, "err.jobAlready", { status: translate(store.settings.lang, `status.${job.status}`).toLowerCase() });
      store.setBookingStatus(bookingId, "cancelled");
      return { ok: true, undo: (fresh) => fresh.store.setBookingStatus(bookingId, "scheduled") };
    },
  }),

  /** Marks a job done on or after its day. Payment is separate, so it then shows as owed. */
  completeJob: defineHandler({
    schema: z.object({ bookingId: id }),
    run: ({ bookingId }, { store, today }) => {
      const job = store.bookings.find((b) => b.id === bookingId);
      if (!job) return fail(store, "err.noJob");
      if (job.status !== "scheduled") return fail(store, "err.jobAlready", { status: translate(store.settings.lang, `status.${job.status}`).toLowerCase() });
      if (job.date > today) return fail(store, "err.notYet");
      store.setBookingStatus(bookingId, "completed");
      return { ok: true, undo: (fresh) => fresh.store.setBookingStatus(bookingId, "scheduled") };
    },
  }),

  /** Books a customer into a free slot for one staff member, for the service's minimum hours. */
  assignJob: defineHandler({
    schema: z.object({ employeeId: id, customerId: id, serviceId: id, date, startHour: hour }),
    run: ({ employeeId, customerId, serviceId, date, startHour }, ctx) => {
      const { store } = ctx;
      if (!store.employees.some((e) => e.id === employeeId)) return fail(store, "err.noStaff");
      if (!store.customers.some((c) => c.id === customerId)) return fail(store, "err.noCustomer");
      const service = store.services.find((s) => s.id === serviceId && s.active);
      if (!service) return fail(store, "err.noService");
      const hours = service.minHours;
      const problem = slotProblem(ctx, { date, startHour, hours, employeeIds: [employeeId] });
      if (problem) return { ok: false, error: problem };
      const price = service.pricing === "fixed" ? service.price : service.price * hours;
      const [bookingId] = store.addBookings([{ customerId, serviceId, date, startHour, hours, price, notes: "", employeeIds: [employeeId], seriesId: null }]);
      return { ok: true, undo: (fresh) => fresh.store.removeBooking(bookingId) };
    },
  }),
};
