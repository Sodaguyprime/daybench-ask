// The online booking link (S10, D33–D35). Pure functions shared by the browser and the server.
import { addDays, parseDate } from "./format";
import type { Booking, BusinessData, Customer } from "./types";

/** A service as the public page sees it: no prices of other jobs, just what can be booked. */
export type PublicService = { id: string; name: string; hours: number };

/** A time that is taken. Never says by whom. */
export type Busy = { date: string; startHour: number; hours: number };

/** What the owner's browser publishes for the public page. Nothing about customers or staff. */
export type Snapshot = {
  businessName: string;
  brandColor: string;
  services: PublicService[];
  workingDays: boolean[]; // index 0 = Sunday
  dayStart: number;
  dayEnd: number;
  daysOff: string[];
  maxPerDay: number; // 0 = no limit
  crews: number; // how many jobs can run at the same time
  busy: Busy[];
  /** The owner's app language, so the page speaks it too. Links published before it existed mean English. */
  lang?: "en" | "ar";
};

export type DaySlots = { date: string; full: boolean; starts: number[] };

const overlaps = (a: { startHour: number; hours: number }, b: { startHour: number; hours: number }) =>
  a.startHour < b.startHour + b.hours && b.startHour < a.startHour + a.hours;

/** Open start times for a job of `hours`, on each working day from `from` for `days` days. */
export function openSlots(snap: Snapshot, hours: number, from: string, days: number): DaySlots[] {
  const out: DaySlots[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(from, i);
    if (!snap.workingDays[parseDate(date).getDay()] || snap.daysOff.includes(date)) continue;
    const taken = snap.busy.filter((b) => b.date === date);
    if (snap.maxPerDay > 0 && taken.length >= snap.maxPerDay) {
      out.push({ date, full: true, starts: [] });
      continue;
    }
    const starts: number[] = [];
    for (let h = snap.dayStart; h + hours <= snap.dayEnd; h++) {
      const slot = { startHour: h, hours };
      if (taken.filter((b) => overlaps(b, slot)).length < Math.max(1, snap.crews)) starts.push(h);
    }
    out.push({ date, full: starts.length === 0, starts });
  }
  return out;
}

/** The public view of the business, built in the owner's browser. Busy times carry no names. */
export function buildSnapshot(data: BusinessData, from: string): Snapshot {
  const s = data.settings;
  return {
    businessName: s.businessName,
    brandColor: s.brandColor,
    services: data.services.filter((x) => x.active).map((x) => ({ id: x.id, name: x.name, hours: x.minHours })),
    workingDays: s.workingDays,
    dayStart: s.dayStart,
    dayEnd: s.dayEnd,
    daysOff: s.daysOff,
    maxPerDay: s.maxBookingsPerDay ?? 0,
    crews: Math.max(1, data.employees.length),
    busy: data.bookings
      .filter((b) => b.status !== "cancelled" && b.date >= from)
      .map((b) => ({ date: b.date, startHour: b.startHour, hours: b.hours })),
    lang: s.lang,
  };
}

/** A booking a visitor made on the public page, waiting for the owner's dashboard to import it. */
export type BookingRequest = {
  id: string;
  serviceId: string;
  date: string;
  startHour: number;
  hours: number;
  name: string;
  phone: string;
  notes: string;
  createdAt: string;
};

const digits = (phone: string) => phone.replace(/\D/g, "");

/**
 * What the dashboard adds for bookings made on the public page. A request already imported
 * (its id is a booking id) is skipped. The customer is matched by phone, or created.
 */
export function importRequests(
  data: Pick<BusinessData, "customers" | "services" | "bookings">,
  requests: BookingRequest[],
): { customers: Customer[]; bookings: Booking[] } {
  const done = new Set(data.bookings.map((b) => b.id));
  const byPhone = new Map(data.customers.map((c) => [digits(c.phone), c.id]));
  const customers: Customer[] = [];
  const bookings: Booking[] = [];
  for (const r of requests) {
    if (done.has(r.id)) continue;
    done.add(r.id);
    let customerId = byPhone.get(digits(r.phone));
    if (!customerId) {
      customerId = `web-${r.id}`;
      customers.push({ id: customerId, name: r.name, phone: r.phone, area: "", address: "", notes: "" });
      byPhone.set(digits(r.phone), customerId);
    }
    const service = data.services.find((s) => s.id === r.serviceId);
    const price = !service ? 0 : service.pricing === "hourly" ? service.price * r.hours : service.price;
    bookings.push({
      id: r.id,
      customerId,
      serviceId: r.serviceId,
      date: r.date,
      startHour: r.startHour,
      hours: r.hours,
      price,
      status: "scheduled",
      notes: r.notes ? `Booked online. ${r.notes}` : "Booked online.",
      employeeIds: [],
      seriesId: null,
    });
  }
  return { customers, bookings };
}
