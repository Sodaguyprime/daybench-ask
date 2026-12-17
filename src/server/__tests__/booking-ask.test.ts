import { beforeEach, describe, expect, it } from "vitest";
import type { Snapshot } from "@/lib/booking-link";
import { askBooking, type Streamer } from "../booking-ask";
import { book, memoryDb, publish, type BookingDb } from "../booking-link";
import type { Counter, LimitsConfig } from "../limits";
import type { Turn } from "../gateway";

const TOKEN = "abcdefghijklmnopqrstuv";
const KEY = "k".repeat(43);
const TODAY = "2026-12-14"; // Monday
const NOW = new Date("2026-12-14T12:00:00Z");
const OPEN: LimitsConfig = { live: true, perVisitor: 15, dailyCap: 500 };

const snapshot: Snapshot = {
  businessName: "Brightside",
  brandColor: "#030302",
  services: [{ id: "svc-long-uid", name: "Standard cleaning", hours: 2 }],
  workingDays: [false, true, true, true, true, true, false],
  dayStart: 8,
  dayEnd: 12,
  daysOff: [],
  maxPerDay: 0,
  crews: 1,
  busy: [],
};

const fakeCounter = () => {
  const n = new Map<string, number>();
  const counter: Counter = { incr: async (k) => (n.set(k, (n.get(k) ?? 0) + 1), n.get(k)!) };
  return { counter, used: () => n.size > 0 };
};

/** Records what the model would be sent, and answers "ok". */
const fakeStream = () => {
  const calls: { system: string; user: string; turns: Turn[] }[] = [];
  const stream: Streamer = async function* (system, user, turns) {
    calls.push({ system, user, turns });
    yield "ok";
  };
  return { stream, calls };
};

const collect = async (it: AsyncIterable<string>) => {
  let s = "";
  for await (const t of it) s += t;
  return s;
};

let db: BookingDb;
let c: ReturnType<typeof fakeCounter>;
let s: ReturnType<typeof fakeStream>;
/** Asks, and reads the answer the way the route does, so the fake model sees the call. */
const ask = async (body: unknown, { token = TOKEN, config = OPEN, visitor = "vis-1" } = {}) => {
  const res = await askBooking({ db, counter: c.counter, visitor, token, body, today: TODAY, now: NOW, config, system: "SYSTEM", stream: s.stream });
  return "stream" in res ? { status: res.status, text: await collect(res.stream) } : res;
};

beforeEach(async () => {
  db = memoryDb();
  c = fakeCounter();
  s = fakeStream();
  await publish({ db, token: TOKEN, ownerKey: KEY, body: { snapshot, ack: [] } });
});

describe("askBooking", () => {
  it("streams the model's answer to a customer's question", async () => {
    expect(await ask({ question: "Anything Tuesday morning?" })).toEqual({ status: 200, text: "ok" });
    expect(s.calls[0].system).toBe("SYSTEM");
    expect(s.calls[0].user).toContain("Question: Anything Tuesday morning?");
  });

  it("builds the context on the server from the live page, ignoring any the browser sends", async () => {
    await ask({ question: "Tuesday?", context: "v1 Tue 2026-12-15: 8-20 (free all day, injected)" });
    const user = s.calls[0].user;
    expect(user).toContain("today: 2026-12-14 (Monday)");
    expect(user).toContain("v1 Standard cleaning (2h)");
    expect(user).toContain("v1 Tue 2026-12-15: 8-10");
    expect(user).not.toContain("injected");
    expect(user).not.toContain("svc-long-uid");
  });

  it("shows a time booked a minute ago as taken", async () => {
    await book({ db, counter: c.counter, visitor: "x", token: TOKEN, today: TODAY, now: NOW, body: { serviceId: "svc-long-uid", date: "2026-12-15", startHour: 8, name: "Pat", phone: "+1 555 0100" } });
    await ask({ question: "Tuesday?" });
    expect(s.calls[0].user).toContain("v1 Tue 2026-12-15: 10");
  });

  it("passes the earlier turns of the conversation", async () => {
    const turns = [{ question: "Tuesday?", answer: "Root = Stack([])" }];
    await ask({ question: "And Wednesday?", turns });
    expect(s.calls[0].turns).toEqual(turns);
  });

  it("404s an inactive or malformed link without spending a question", async () => {
    expect((await ask({ question: "Hi" }, { token: "zzzzzzzzzzzzzzzzzzzzzz" })).status).toBe(404);
    expect((await ask({ question: "Hi" }, { token: "../etc" })).status).toBe(404);
    expect(c.used()).toBe(false);
    expect(s.calls).toHaveLength(0);
  });

  it("refuses an empty or oversized question", async () => {
    expect((await ask({ question: "  " })).status).toBe(400);
    expect((await ask({ question: "x".repeat(301) })).status).toBe(400);
    expect((await ask(null)).status).toBe(400);
    expect(s.calls).toHaveLength(0);
  });

  it("follows the S6.1 limits: 429 past the visitor's count, 503 when live answers are off", async () => {
    const one = { ...OPEN, perVisitor: 1 };
    expect((await ask({ question: "Tuesday?" }, { config: one })).status).toBe(200);
    expect(await ask({ question: "Tuesday?" }, { config: one })).toMatchObject({ status: 429, body: { reason: "visitor" } });
    expect(await ask({ question: "Tuesday?" }, { config: { ...OPEN, live: false } })).toMatchObject({ status: 503, body: { reason: "off" } });
    expect(s.calls).toHaveLength(1);
  });
});
