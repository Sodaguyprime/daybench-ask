import { createHash } from "node:crypto";

/** The one Redis operation the limits need: add 1, set a TTL on first use, return the new count. */
export interface Counter {
  incr(key: string, ttlSeconds: number): Promise<number>;
}

export type LimitsConfig = { live: boolean; perVisitor: number; dailyCap: number };
export type LimitResult = { ok: true } | { ok: false; reason: "off" | "visitor" | "cap" };

/** Two days, so a key outlives its UTC day wherever the clock is, then goes away. */
const TTL_SECONDS = 2 * 86_400;

const positive = (raw: string | undefined, fallback: number) => {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : fallback;
};

/** ASK_LIVE (kill switch), ASK_PER_VISITOR_PER_DAY and ASK_DAILY_CAP, with the spec's defaults. */
export function readLimitsConfig(env: Record<string, string | undefined> = process.env): LimitsConfig {
  return {
    live: env.ASK_LIVE !== "0",
    perVisitor: positive(env.ASK_PER_VISITOR_PER_DAY, 15),
    dailyCap: positive(env.ASK_DAILY_CAP, 500),
  };
}

/** An opaque per-visitor id from the IP and the cookie id, so raw IPs never reach Redis. */
export function visitorHash(ip: string, cookieId: string): string {
  return createHash("sha256").update(`${ip}|${cookieId}`).digest("hex").slice(0, 32);
}

/**
 * May this visitor ask a live question now? Counts the question if so.
 * Order: kill switch, then the visitor's limit, then the global daily cap
 * (a visitor who is already blocked does not spend the cap). Days are UTC.
 */
export async function checkLimits({
  visitor,
  counter,
  now,
  config,
}: {
  visitor: string;
  counter: Counter;
  now: Date;
  config: LimitsConfig;
}): Promise<LimitResult> {
  if (!config.live) return { ok: false, reason: "off" };
  const day = now.toISOString().slice(0, 10);
  if ((await counter.incr(`ask:v:${day}:${visitor}`, TTL_SECONDS)) > config.perVisitor) return { ok: false, reason: "visitor" };
  if ((await counter.incr(`ask:day:${day}`, TTL_SECONDS)) > config.dailyCap) return { ok: false, reason: "cap" };
  return { ok: true };
}

/** Upstash over its REST API: SET NX with the TTL, then INCR, in one pipeline call. */
function upstashCounter(url: string, token: string): Counter {
  return {
    async incr(key, ttlSeconds) {
      const res = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify([
          ["SET", key, "0", "EX", String(ttlSeconds), "NX"],
          ["INCR", key],
        ]),
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`Upstash HTTP ${res.status}`);
      const [, incr] = (await res.json()) as { result?: number; error?: string }[];
      if (typeof incr?.result !== "number") throw new Error(`Upstash: ${incr?.error ?? "bad reply"}`);
      return incr.result;
    },
  };
}

/** Local dev without Upstash: an in-process counter. Not shared between serverless instances. */
function memoryCounter(): Counter {
  const keys = new Map<string, { n: number; expires: number }>();
  return {
    async incr(key, ttlSeconds) {
      const now = Date.now();
      const hit = keys.get(key);
      if (hit && hit.expires > now) return ++hit.n;
      keys.set(key, { n: 1, expires: now + ttlSeconds * 1000 });
      return 1;
    },
  };
}

let counter: Counter | null = null;

/** Upstash when its env vars are set, otherwise the in-memory counter (with a warning in production). */
export function getCounter(): Counter {
  if (counter) return counter;
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL; // KV_* = names the Vercel Marketplace integration sets
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (url && token) return (counter = upstashCounter(url, token));
  if (process.env.NODE_ENV === "production") console.warn("[limits] Upstash is not set; using an in-memory counter");
  return (counter = memoryCounter());
}
