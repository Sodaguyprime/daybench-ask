import { beforeEach, describe, expect, it } from "vitest";
import type { Snapshot } from "@/lib/booking-link";
import { book, memoryDb, publish, revoke, view, type BookingDb } from "../booking-link";
import type { Counter } from "../limits";

const TOKEN = "abcdefghijklmnopqrstuv"; // 22 chars, like a real one
const KEY = "k".repeat(43);
const TODAY = "2026-12-14"; // Monday; the page offers tomorrow onwards

const snapshot = (over: Partial<Snapshot> = {}): Snapshot => ({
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

const fakeCounter = (): Counter => {
  const n = new Map<string, number>();
  return { incr: async (k) => (n.set(k, (n.get(k) ?? 0) + 1), n.get(k)!) };
};

const request = (over: Record<string, unknown> = {}) => ({
  serviceId: "v1",
  date: "2026-12-15",
  startHour: 8,
  name: "Pat Lee",
  phone: "+1 555 0100",
  notes: "",
  ...over,
});

let db: BookingDb;
let counter: Counter;
const doBook = (body: unknown, visitor = "v-1") => book({ db, counter, visitor, token: TOKEN, body, today: TODAY, now: new Date("2026-12-14T12:00:00Z") });
beforeEach(() => {
  db = memoryDb();
  counter = fakeCounter();
});

describe("publish and view", () => {
  it("shows a published link's business and open times, from tomorrow", async () => {
    expect((await publish({ db, token: TOKEN, ownerKey: KEY, body: { snapshot: snapshot(), ack: [] } })).status).toBe(200);
    const res = await view({ db, token: TOKEN, today: TODAY });
    expect(res.status).toBe(200);
    const body = res.body as { businessName: string; services: { id: string; days: { date: string; starts: number[] }[] }[] };
    expect(body.businessName).toBe("Brightside");
    expect(body.services[0].days[0]).toEqual({ date: "2026-12-15", full: false, starts: [8, 9, 10] });
  });

  it("shows the page in the owner's language, English when the link doesn't say", async () => {
    await publish({ db, token: TOKEN, ownerKey: KEY, body: { snapshot: snapshot(), ack: [] } });
    expect((await view({ db, token: TOKEN, today: TODAY })).body).toMatchObject({ lang: "en" });
    await publish({ db, token: TOKEN, ownerKey: KEY, body: { snapshot: snapshot({ lang: "ar" }), ack: [] } });
    expect((await view({ db, token: TOKEN, today: TODAY })).body).toMatchObject({ lang: "ar" });
  });

  it("404s an unknown or malformed token", async () => {
    expect((await view({ db, token: TOKEN, today: TODAY })).status).toBe(404);
    expect((await view({ db, token: "../etc", today: TODAY })).status).toBe(404);
  });
});

describe("book", () => {
  beforeEach(async () => {
    await publish({ db, token: TOKEN, ownerKey: KEY, body: { snapshot: snapshot({ maxPerDay: 2 }), ack: [] } });
  });

  it("takes a booking in an open time and shows that time as taken", async () => {
    const res = await doBook(request());
    expect(res.status).toBe(201);
    const [req] = await db.listRequests(TOKEN);
    expect(req).toMatchObject({ serviceId: "v1", date: "2026-12-15", startHour: 8, hours: 2, name: "Pat Lee" });
    const page = (await view({ db, token: TOKEN, today: TODAY })).body as { services: { days: { starts: number[] }[] }[] };
    expect(page.services[0].days[0].starts).toEqual([10]);
  });

  it("says why it refused with a code the page can put in its own language", async () => {
    await doBook(request());
    expect((await doBook(request(), "v-2")).body).toMatchObject({ code: "taken" });
    expect((await doBook({ nope: true }, "v-2")).body).toMatchObject({ code: "details" });
  });

  it("refuses a time that isn't open", async () => {
    await doBook(request());
    expect((await doBook(request({ startHour: 9 }), "v-2")).status).toBe(409);
    expect((await doBook(request({ startHour: 11 }), "v-2")).status).toBe(409); // runs past closing
    expect((await doBook(request({ date: "2026-12-14" }), "v-2")).status).toBe(409); // today
  });

  it("refuses once the day reaches the daily cap", async () => {
    await publish({ db, token: TOKEN, ownerKey: KEY, body: { snapshot: snapshot({ maxPerDay: 2, crews: 5 }), ack: [] } });
    expect((await doBook(request({ startHour: 8 }), "a")).status).toBe(201);
    expect((await doBook(request({ startHour: 9 }), "b")).status).toBe(201);
    expect((await doBook(request({ startHour: 10 }), "c")).status).toBe(409);
  });

  it("rejects a bad payload or unknown service", async () => {
    expect((await doBook({ ...request(), name: "" })).status).toBe(400);
    expect((await doBook({ ...request(), startHour: "8" })).status).toBe(400);
    expect((await doBook(request({ serviceId: "nope" }))).status).toBe(409);
  });

  it("limits one visitor to 5 bookings a day", async () => {
    await publish({ db, token: TOKEN, ownerKey: KEY, body: { snapshot: snapshot({ crews: 50, dayEnd: 20 }), ack: [] } });
    for (let i = 0; i < 5; i++) expect((await doBook(request({ startHour: 8 + i }))).status).toBe(201);
    expect((await doBook(request({ startHour: 14 }))).status).toBe(429);
    expect((await doBook(request({ startHour: 14 }), "someone-else")).status).toBe(201);
  });

  it("404s when the link is off", async () => {
    await revoke({ db, token: TOKEN, ownerKey: KEY });
    expect((await doBook(request())).status).toBe(404);
  });
});

describe("owner sync", () => {
  beforeEach(async () => {
    await publish({ db, token: TOKEN, ownerKey: KEY, body: { snapshot: snapshot(), ack: [] } });
  });

  it("returns waiting bookings, and drops them once acknowledged", async () => {
    await doBook(request());
    const first = (await publish({ db, token: TOKEN, ownerKey: KEY, body: { snapshot: snapshot(), ack: [] } })).body as { requests: { id: string }[] };
    expect(first.requests).toHaveLength(1);
    const next = (await publish({ db, token: TOKEN, ownerKey: KEY, body: { snapshot: snapshot(), ack: [first.requests[0].id] } })).body as { requests: unknown[] };
    expect(next.requests).toEqual([]);
  });

  it("won't let another key publish over, read or revoke the link", async () => {
    const other = "x".repeat(43);
    expect((await publish({ db, token: TOKEN, ownerKey: other, body: { snapshot: snapshot({ businessName: "Evil" }), ack: [] } })).status).toBe(403);
    expect((await revoke({ db, token: TOKEN, ownerKey: other })).status).toBe(403);
    expect((await view({ db, token: TOKEN, today: TODAY })).body).toMatchObject({ businessName: "Brightside" });
  });

  it("rejects a short owner key or a bad snapshot", async () => {
    expect((await publish({ db, token: TOKEN, ownerKey: "short", body: { snapshot: snapshot(), ack: [] } })).status).toBe(404);
    expect((await publish({ db, token: TOKEN, ownerKey: KEY, body: { snapshot: { ...snapshot(), brandColor: "red" }, ack: [] } })).status).toBe(400);
  });

  it("revoking turns the page off", async () => {
    expect((await revoke({ db, token: TOKEN, ownerKey: KEY })).status).toBe(204);
    expect((await view({ db, token: TOKEN, today: TODAY })).status).toBe(404);
  });
});
