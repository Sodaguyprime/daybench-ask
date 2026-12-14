import { addDays } from "@/lib/format";
import type { Baisa, Booking, BusinessData, Service } from "@/lib/types";

type Data = Pick<BusinessData, "customers" | "bookings" | "payments">;

/** One customer at a glance. `spent` is money actually received; visits are completed jobs. */
export type CustomerRow = {
  id: string;
  name: string;
  area: string;
  jobs: number;
  spent: Baisa;
  lastVisit: string | null;
  nextVisit: string | null;
};

export type CustomerSort = "spent" | "lapsed" | "recent" | "name";

function rows(data: Data, today: string): Map<string, CustomerRow> {
  const paid = new Map<string, Baisa>();
  for (const p of data.payments) paid.set(p.bookingId, (paid.get(p.bookingId) ?? 0) + p.amount);
  const out = new Map(
    data.customers.map((c) => [
      c.id,
      { id: c.id, name: c.name, area: c.area, jobs: 0, spent: 0, lastVisit: null, nextVisit: null } as CustomerRow,
    ]),
  );
  for (const b of data.bookings) {
    const r = out.get(b.customerId);
    if (!r || b.status === "cancelled") continue;
    r.jobs += 1;
    r.spent += paid.get(b.id) ?? 0;
    if (b.status === "completed" && (!r.lastVisit || b.date > r.lastVisit)) r.lastVisit = b.date;
    if (b.status === "scheduled" && b.date >= today && (!r.nextVisit || b.date < r.nextVisit)) r.nextVisit = b.date;
  }
  return out;
}

/** One customer's row, or null for an unknown id. */
export function customerRow(data: Data, today: string, customerId: string): CustomerRow | null {
  return rows(data, today).get(customerId) ?? null;
}

/**
 * Customers for a list. `notSinceDays`: only people seen before but not in that many days,
 * with nothing booked ahead ("who hasn't booked in 2 months?"); 0 means no filter, because the
 * model writes it as a placeholder to reach `limit`. Null for nonsense limits.
 */
export function customerList(
  data: Data,
  today: string,
  { sort, notSinceDays, limit }: { sort: CustomerSort; notSinceDays?: number; limit?: number },
): CustomerRow[] | null {
  if (notSinceDays !== undefined && !(Number.isInteger(notSinceDays) && notSinceDays >= 0)) return null;
  if (limit !== undefined && !(Number.isInteger(limit) && limit > 0)) return null;
  let list = [...rows(data, today).values()];
  if (notSinceDays) {
    const cutoff = addDays(today, -notSinceDays);
    list = list.filter((r) => r.lastVisit && r.lastVisit <= cutoff && !r.nextVisit);
  }
  if (sort === "lapsed" || sort === "recent") list = list.filter((r) => r.lastVisit);
  const byName = (a: CustomerRow, b: CustomerRow) => a.name.localeCompare(b.name);
  const order: Record<CustomerSort, (a: CustomerRow, b: CustomerRow) => number> = {
    spent: (a, b) => b.spent - a.spent || byName(a, b),
    lapsed: (a, b) => a.lastVisit!.localeCompare(b.lastVisit!) || byName(a, b),
    recent: (a, b) => b.lastVisit!.localeCompare(a.lastVisit!) || byName(a, b),
    name: byName,
  };
  list.sort(order[sort]);
  return limit ? list.slice(0, limit) : list;
}

/** One customer's bookings, newest first. */
export function customerHistory(data: Pick<Data, "bookings">, customerId: string): Booking[] {
  return data.bookings.filter((b) => b.customerId === customerId).sort((a, b) => b.date.localeCompare(a.date) || b.startHour - a.startHour);
}

/** What a rebooking starts from: the service, length and staff of their last live booking. */
export function rebookDefaults(
  data: Pick<Data, "bookings">,
  customerId: string,
): { serviceId: string; hours: number; employeeIds: string[] } | null {
  const last = customerHistory(data, customerId).find((b) => b.status !== "cancelled");
  return last ? { serviceId: last.serviceId, hours: last.hours, employeeIds: last.employeeIds } : null;
}

/** The booking form's price rule: hourly services per hour, fixed ones per job. */
export function bookingPrice(service: Pick<Service, "pricing" | "price">, hours: number): Baisa {
  return service.pricing === "fixed" ? service.price : Math.round(service.price * hours);
}
