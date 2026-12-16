import { describe, expect, it } from "vitest";
import { buildSnapshot, importRequests, openSlots, type BookingRequest, type Snapshot } from "../booking-link";
import { demoData } from "../demo";

// 2026-12-14 is a Monday.
const snap = (over: Partial<Snapshot> = {}): Snapshot => ({
  businessName: "Brightside",
  brandColor: "#030302",
  services: [{ id: "v1", name: "Standard cleaning", hours: 2 }],
  workingDays: [false, true, true, true, true, true, false],
  dayStart: 8,
  dayEnd: 12,
  daysOff: [],
  maxPerDay: 0,
  crews: 1,
  busy: [],
  ...over,
});

describe("openSlots", () => {
  it("offers every hourly start that fits the service inside working hours", () => {
    expect(openSlots(snap(), 2, "2026-12-14", 1)).toEqual([{ date: "2026-12-14", full: false, starts: [8, 9, 10] }]);
  });

  it("skips non-working days and days off", () => {
    // Sat 19, Sun 20 are off by weekday; Tue 15 is a day off.
    const dates = openSlots(snap({ daysOff: ["2026-12-15"] }), 2, "2026-12-14", 7).map((d) => d.date);
    expect(dates).toEqual(["2026-12-14", "2026-12-16", "2026-12-17", "2026-12-18"]);
  });

  it("marks a day full once it holds the daily cap of bookings", () => {
    const busy = [
      { date: "2026-12-14", startHour: 8, hours: 1 },
      { date: "2026-12-14", startHour: 11, hours: 1 },
    ];
    expect(openSlots(snap({ busy, maxPerDay: 2, crews: 5 }), 1, "2026-12-14", 1)).toEqual([{ date: "2026-12-14", full: true, starts: [] }]);
    // No limit: the same day still has room.
    expect(openSlots(snap({ busy, maxPerDay: 0, crews: 5 }), 1, "2026-12-14", 1)[0].full).toBe(false);
  });

  it("offers a time only while fewer jobs overlap it than there are crews", () => {
    const busy = [{ date: "2026-12-14", startHour: 9, hours: 2 }];
    expect(openSlots(snap({ busy, crews: 1 }), 1, "2026-12-14", 1)[0].starts).toEqual([8, 11]);
    expect(openSlots(snap({ busy, crews: 2 }), 1, "2026-12-14", 1)[0].starts).toEqual([8, 9, 10, 11]);
  });

  it("is full when no time is left even under the cap", () => {
    const busy = [{ date: "2026-12-14", startHour: 8, hours: 4 }];
    expect(openSlots(snap({ busy, maxPerDay: 5 }), 1, "2026-12-14", 1)).toEqual([{ date: "2026-12-14", full: true, starts: [] }]);
  });
});

describe("buildSnapshot", () => {
  const data = demoData("2026-12-14");

  it("publishes busy times and services but nothing about customers or staff", () => {
    const s = buildSnapshot({ ...data, settings: { ...data.settings, maxBookingsPerDay: 4, bookingLink: null } }, "2026-12-14");
    const json = JSON.stringify(s);
    for (const c of data.customers) expect(json).not.toContain(c.name);
    for (const e of data.employees) expect(json).not.toContain(e.name);
    expect(json).not.toContain(data.customers[0].id);
    expect(s.maxPerDay).toBe(4);
    expect(s.crews).toBe(data.employees.length);
    expect(s.services.map((x) => x.name)).toEqual(data.services.filter((x) => x.active).map((x) => x.name));
  });

  it("tells the page which language the owner uses", () => {
    expect(buildSnapshot(data, "2026-12-14").lang).toBe("en");
    expect(buildSnapshot({ ...data, settings: { ...data.settings, lang: "ar" } }, "2026-12-14").lang).toBe("ar");
  });

  it("counts only live bookings from today on", () => {
    const s = buildSnapshot(data, "2026-12-14");
    const live = data.bookings.filter((b) => b.status !== "cancelled" && b.date >= "2026-12-14");
    expect(s.busy).toHaveLength(live.length);
    expect(Object.keys(s.busy[0]).sort()).toEqual(["date", "hours", "startHour"]);
  });
});

describe("importRequests", () => {
  const data = demoData("2026-12-14");
  const hourly = data.services.find((s) => s.pricing === "hourly")!;
  const req = (over: Partial<BookingRequest> = {}): BookingRequest => ({
    id: "r1",
    serviceId: hourly.id,
    date: "2026-12-15",
    startHour: 9,
    hours: 3,
    name: "Pat Lee",
    phone: "+1 555 0100",
    notes: "Side door",
    createdAt: "2026-12-14T12:00:00Z",
    ...over,
  });

  it("turns a request into a scheduled booking for a new customer, priced from the service", () => {
    const out = importRequests(data, [req()]);
    expect(out.customers).toEqual([{ id: "web-r1", name: "Pat Lee", phone: "+1 555 0100", area: "", address: "", notes: "" }]);
    expect(out.bookings).toEqual([
      {
        id: "r1",
        customerId: "web-r1",
        serviceId: hourly.id,
        date: "2026-12-15",
        startHour: 9,
        hours: 3,
        price: hourly.price * 3,
        status: "scheduled",
        notes: "Booked online. Side door",
        employeeIds: [],
        seriesId: null,
      },
    ]);
  });

  it("books an existing customer when the phone matches, ignoring formatting", () => {
    const known = data.customers[1];
    const out = importRequests(data, [req({ phone: ` (${known.phone.replace(/\D/g, "")}) ` })]);
    expect(out.customers).toEqual([]);
    expect(out.bookings[0].customerId).toBe(known.id);
  });

  it("skips requests already imported, and makes one customer for repeat phones", () => {
    const once = importRequests(data, [req()]);
    const merged = { ...data, customers: [...data.customers, ...once.customers], bookings: [...data.bookings, ...once.bookings] };
    expect(importRequests(merged, [req()])).toEqual({ customers: [], bookings: [] });
    const two = importRequests(data, [req({ id: "a" }), req({ id: "b", startHour: 13 })]);
    expect(two.customers).toHaveLength(1);
    expect(two.bookings.map((b) => b.customerId)).toEqual(["web-a", "web-a"]);
  });
});
