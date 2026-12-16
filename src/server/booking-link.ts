// The online booking link's server side (S10, D33–D35). Route handlers in src/app/api/book/
// are thin wrappers around these functions, which take their storage as an argument.
import { createHash } from "node:crypto";
import { z } from "zod/v4";
import { addDays } from "@/lib/format";
import type { Counter } from "./limits";
import { openSlots, type BookingRequest, type Snapshot } from "@/lib/booking-link";

export type LinkRecord = { ownerHash: string; snapshot: Snapshot };

/** The storage the link needs. Requests live apart from the snapshot, so an owner sync never wipes a new booking. */
export interface BookingDb {
  getLink(token: string): Promise<LinkRecord | null>;
  putLink(token: string, rec: LinkRecord, ttlSeconds: number): Promise<void>;
  deleteLink(token: string): Promise<void>;
  addRequest(token: string, req: BookingRequest, ttlSeconds: number): Promise<void>;
  listRequests(token: string): Promise<BookingRequest[]>;
  ackRequests(token: string, ids: string[]): Promise<void>;
}

export type Result = { status: number; body: unknown };

/** A link lives 30 days after the owner's last sync (D34). */
export const LINK_TTL = 30 * 86_400;
/** How far ahead the page offers times. */
export const DAYS_AHEAD = 14;

const TOKEN = /^[A-Za-z0-9_-]{22}$/;
const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");
const notFound: Result = { status: 404, body: { error: "This booking link is not active", code: "inactive" } };

const SnapshotSchema = z.object({
  businessName: z.string().max(80),
  brandColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  services: z.array(z.object({ id: z.string().max(64), name: z.string().max(80), hours: z.number().positive().max(24) })).max(50),
  workingDays: z.array(z.boolean()).length(7),
  dayStart: z.number().min(0).max(24),
  dayEnd: z.number().min(0).max(24),
  daysOff: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).max(400),
  maxPerDay: z.number().int().min(0).max(100),
  crews: z.number().int().min(1).max(100),
  busy: z.array(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), startHour: z.number(), hours: z.number() })).max(2000),
  lang: z.enum(["en", "ar"]).default("en"),
});
const PublishBody = z.object({ snapshot: SnapshotSchema, ack: z.array(z.string().max(64)).max(200) });

/**
 * The owner's sync: replaces the snapshot, drops requests the dashboard has imported (`ack`),
 * and returns the requests still waiting. The first publish claims the token for this owner key.
 */
export async function publish({ db, token, ownerKey, body }: { db: BookingDb; token: string; ownerKey: string; body: unknown }): Promise<Result> {
  if (!TOKEN.test(token) || ownerKey.length < 32) return notFound;
  const parsed = PublishBody.safeParse(body);
  if (!parsed.success) return { status: 400, body: { error: "Bad request" } };
  const existing = await db.getLink(token);
  const ownerHash = hashKey(ownerKey);
  if (existing && existing.ownerHash !== ownerHash) return { status: 403, body: { error: "Not your link" } };
  if (parsed.data.ack.length) await db.ackRequests(token, parsed.data.ack);
  await db.putLink(token, { ownerHash, snapshot: parsed.data.snapshot }, LINK_TTL);
  return { status: 200, body: { requests: await db.listRequests(token) } };
}

/** The snapshot plus bookings the owner hasn't imported yet, so a time booked a minute ago shows as taken. */
async function liveSnapshot(db: BookingDb, token: string): Promise<Snapshot | null> {
  const rec = await db.getLink(token);
  if (!rec) return null;
  const pending = await db.listRequests(token);
  return { ...rec.snapshot, busy: [...rec.snapshot.busy, ...pending.map((r) => ({ date: r.date, startHour: r.startHour, hours: r.hours }))] };
}

/** What the public page shows: the business, and open times per service from tomorrow. */
export async function view({ db, token, today }: { db: BookingDb; token: string; today: string }): Promise<Result> {
  if (!TOKEN.test(token)) return notFound;
  const snap = await liveSnapshot(db, token);
  if (!snap) return notFound;
  const from = addDays(today, 1);
  return {
    status: 200,
    body: {
      businessName: snap.businessName,
      brandColor: snap.brandColor,
      lang: snap.lang ?? "en",
      services: snap.services.map((s) => ({ ...s, days: openSlots(snap, s.hours, from, DAYS_AHEAD) })),
    },
  };
}

/** Bookings one visitor may make per day, and requests a link may hold before the owner imports them. */
export const PER_VISITOR_PER_DAY = 5;
const MAX_PENDING = 100;

const BookBody = z.object({
  serviceId: z.string().max(64),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startHour: z.number().min(0).max(24),
  name: z.string().trim().min(1).max(80),
  phone: z.string().trim().min(5).max(30),
  notes: z.string().trim().max(300).default(""),
});

/** A visitor books a time. Checked against the live snapshot, so a taken or full time is refused. */
export async function book({
  db,
  counter,
  visitor,
  token,
  body,
  today,
  now,
}: {
  db: BookingDb;
  counter: Counter;
  visitor: string;
  token: string;
  body: unknown;
  today: string;
  now: Date;
}): Promise<Result> {
  if (!TOKEN.test(token)) return notFound;
  const parsed = BookBody.safeParse(body);
  if (!parsed.success) return { status: 400, body: { error: "Please check your details", code: "details" } };
  const snap = await liveSnapshot(db, token);
  if (!snap) return notFound;
  const day = now.toISOString().slice(0, 10);
  if ((await counter.incr(`book:v:${day}:${visitor}`, 2 * 86_400)) > PER_VISITOR_PER_DAY) {
    return { status: 429, body: { error: "Too many bookings today. Please call the business instead.", code: "tooMany" } };
  }
  const b = parsed.data;
  const service = snap.services.find((s) => s.id === b.serviceId);
  const taken = { status: 409, body: { error: "That time was just taken. Please pick another.", code: "taken" } };
  if (!service || b.date <= today) return taken;
  const [slots] = openSlots(snap, service.hours, b.date, 1);
  if (slots?.date !== b.date || !slots.starts.includes(b.startHour)) return taken;
  if ((await db.listRequests(token)).length >= MAX_PENDING) return { status: 429, body: { error: "Bookings are paused. Please try later.", code: "paused" } };

  const req: BookingRequest = { id: crypto.randomUUID(), ...b, hours: service.hours, createdAt: now.toISOString() };
  await db.addRequest(token, req, LINK_TTL);
  return { status: 201, body: { id: req.id } };
}

/** The owner turns the link off. The token stops working at once. */
export async function revoke({ db, token, ownerKey }: { db: BookingDb; token: string; ownerKey: string }): Promise<Result> {
  if (!TOKEN.test(token)) return notFound;
  const rec = await db.getLink(token);
  if (!rec) return { status: 204, body: null };
  if (rec.ownerHash !== hashKey(ownerKey)) return { status: 403, body: { error: "Not your link" } };
  await db.deleteLink(token);
  return { status: 204, body: null };
}

// ---- Storage ----

/** Tests and local dev without Upstash. Not shared between serverless instances. */
export function memoryDb(): BookingDb {
  const links = new Map<string, LinkRecord>();
  const reqs = new Map<string, Map<string, BookingRequest>>();
  return {
    async getLink(token) {
      return links.get(token) ?? null;
    },
    async putLink(token, rec) {
      links.set(token, rec);
    },
    async deleteLink(token) {
      links.delete(token);
      reqs.delete(token);
    },
    async addRequest(token, req) {
      if (!reqs.has(token)) reqs.set(token, new Map());
      reqs.get(token)!.set(req.id, req);
    },
    async listRequests(token) {
      return [...(reqs.get(token)?.values() ?? [])];
    },
    async ackRequests(token, ids) {
      for (const id of ids) reqs.get(token)?.delete(id);
    },
  };
}

/** Upstash over its REST API: the snapshot is a string key, requests a hash keyed by request id. */
function upstashDb(url: string, restToken: string): BookingDb {
  const base = url.replace(/\/$/, "");
  const run = async (...commands: (string | number)[][]) => {
    const res = await fetch(`${base}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${restToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(commands.map((c) => c.map(String))),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Upstash HTTP ${res.status}`);
    const out = (await res.json()) as { result?: unknown; error?: string }[];
    const bad = out.find((r) => r.error);
    if (bad) throw new Error(`Upstash: ${bad.error}`);
    return out.map((r) => r.result);
  };
  const linkKey = (t: string) => `book:link:${t}`;
  const reqKey = (t: string) => `book:req:${t}`;
  return {
    async getLink(token) {
      const [raw] = await run(["GET", linkKey(token)]);
      return typeof raw === "string" ? (JSON.parse(raw) as LinkRecord) : null;
    },
    async putLink(token, rec, ttl) {
      await run(["SET", linkKey(token), JSON.stringify(rec), "EX", ttl], ["EXPIRE", reqKey(token), ttl]);
    },
    async deleteLink(token) {
      await run(["DEL", linkKey(token), reqKey(token)]);
    },
    async addRequest(token, req, ttl) {
      await run(["HSET", reqKey(token), req.id, JSON.stringify(req)], ["EXPIRE", reqKey(token), ttl]);
    },
    async listRequests(token) {
      const [flat] = await run(["HVALS", reqKey(token)]);
      return Array.isArray(flat) ? flat.map((s) => JSON.parse(String(s)) as BookingRequest) : [];
    },
    async ackRequests(token, ids) {
      await run(["HDEL", reqKey(token), ...ids]);
    },
  };
}

let db: BookingDb | null = null;

/** Upstash when its env vars are set (same ones as S6.1), otherwise in memory. */
export function getBookingDb(): BookingDb {
  if (db) return db;
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL; // KV_* = names the Vercel Marketplace integration sets
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (url && token) return (db = upstashDb(url, token));
  if (process.env.NODE_ENV === "production") console.warn("[book] Upstash is not set; booking links live in memory only");
  return (db = memoryDb());
}
