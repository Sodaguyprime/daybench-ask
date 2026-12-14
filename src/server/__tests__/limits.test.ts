import { beforeEach, describe, expect, it } from "vitest";
import { checkLimits, readLimitsConfig, visitorHash, type Counter } from "../limits";

/** A fake Redis: INCR with a TTL, expiring keys against a fake clock. */
function fakeCounter(clock: { now: number }): Counter & { keys: Map<string, { n: number; expires: number }> } {
  const keys = new Map<string, { n: number; expires: number }>();
  return {
    keys,
    async incr(key, ttlSeconds) {
      const hit = keys.get(key);
      if (hit && hit.expires > clock.now) {
        hit.n += 1;
        return hit.n;
      }
      keys.set(key, { n: 1, expires: clock.now + ttlSeconds * 1000 });
      return 1;
    },
  };
}

const config = { live: true, perVisitor: 3, dailyCap: 5 };

describe("checkLimits", () => {
  let clock: { now: number };
  let counter: ReturnType<typeof fakeCounter>;
  const ask = (visitor = "a", cfg = config) => checkLimits({ visitor, counter, now: new Date(clock.now), config: cfg });

  beforeEach(() => {
    clock = { now: Date.UTC(2026, 11, 13, 10) };
    counter = fakeCounter(clock);
  });

  it("allows a visitor up to the per-visitor limit, then blocks", async () => {
    for (let i = 0; i < 3; i++) expect(await ask()).toEqual({ ok: true });
    expect(await ask()).toEqual({ ok: false, reason: "visitor" });
  });

  it("counts each visitor separately", async () => {
    for (let i = 0; i < 3; i++) await ask("a");
    expect(await ask("b")).toEqual({ ok: true });
  });

  it("blocks everyone past the daily cap", async () => {
    for (const v of ["a", "a", "b", "b", "c"]) expect(await ask(v)).toEqual({ ok: true });
    expect(await ask("d")).toEqual({ ok: false, reason: "cap" });
  });

  it("does not spend the cap on visitors who are already blocked", async () => {
    for (let i = 0; i < 6; i++) await ask("a"); // 3 allowed, 3 blocked
    expect(await ask("b")).toEqual({ ok: true });
    expect(await ask("b")).toEqual({ ok: true }); // cap at 5 after this one
    expect(await ask("c")).toEqual({ ok: false, reason: "cap" });
  });

  it("resets both limits at the next UTC midnight", async () => {
    for (let i = 0; i < 4; i++) await ask("a");
    expect(await ask("a")).toEqual({ ok: false, reason: "visitor" });
    clock.now = Date.UTC(2026, 11, 14, 0, 0, 1);
    expect(await ask("a")).toEqual({ ok: true });
  });

  it("keys expire so Redis does not fill up", async () => {
    await ask("a");
    for (const { expires } of counter.keys.values()) expect(expires - clock.now).toBeLessThanOrEqual(2 * 86_400_000);
  });

  it("blocks everything and counts nothing when the kill switch is off", async () => {
    expect(await ask("a", { ...config, live: false })).toEqual({ ok: false, reason: "off" });
    expect(counter.keys.size).toBe(0);
  });
});

describe("readLimitsConfig", () => {
  it("uses the spec defaults when nothing is set", () => {
    expect(readLimitsConfig({})).toEqual({ live: true, perVisitor: 15, dailyCap: 500 });
  });

  it("reads ASK_LIVE=0 and the two numbers", () => {
    expect(readLimitsConfig({ ASK_LIVE: "0", ASK_PER_VISITOR_PER_DAY: "4", ASK_DAILY_CAP: "40" })).toEqual({
      live: false,
      perVisitor: 4,
      dailyCap: 40,
    });
  });

  it("falls back to defaults for junk numbers", () => {
    expect(readLimitsConfig({ ASK_PER_VISITOR_PER_DAY: "lots", ASK_DAILY_CAP: "-1" })).toEqual({
      live: true,
      perVisitor: 15,
      dailyCap: 500,
    });
  });
});

describe("visitorHash", () => {
  it("is stable, opaque, and differs by IP or cookie", () => {
    const h = visitorHash("1.2.3.4", "cookie-1");
    expect(h).toBe(visitorHash("1.2.3.4", "cookie-1"));
    expect(h).not.toContain("1.2.3.4");
    expect(h).not.toBe(visitorHash("1.2.3.5", "cookie-1"));
    expect(h).not.toBe(visitorHash("1.2.3.4", "cookie-2"));
  });
});
