import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/ask/route";

// One recorded chip, so this test doesn't depend on the real recordings.
vi.mock("@/openui/cache/recordings.json", () => ({
  default: { recordedOn: "2026-12-14", model: "test", answers: { "ask.chip2": { en: 'DayTimeline("{{tomorrow}}")', ar: "" } } },
}));

const context = "business: Brightside\ntoday: 2027-01-07 (Thursday)\ncurrency: USD\nlang: en";
const ask = (body: object) =>
  POST(new Request("http://localhost/api/ask", { method: "POST", body: JSON.stringify({ context, ...body }) }));

describe("POST /api/ask with cached chips", () => {
  beforeEach(() => vi.stubEnv("ASK_LIVE", "0")); // kill switch: only the cache may answer
  afterEach(() => vi.unstubAllEnvs());

  it("streams a chip's recording even with live answers off", async () => {
    const res = await ask({ question: "What's on tomorrow?" });
    expect(res.status).toBe(200);
    expect(res.headers.get("X-Ask-Source")).toBe("cache");
    expect(await res.text()).toBe('DayTimeline("2027-01-08")');
  });

  it("asks the model about a chip tapped mid-conversation, since the answer depends on it", async () => {
    const res = await ask({ question: "What's on tomorrow?", turns: [{ question: "Who owes me?", answer: "root = Stack([])" }] });
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ reason: "off" });
  });

  it("asks the model about anything that isn't a chip", async () => {
    const res = await ask({ question: "What's on Friday?" });
    expect(res.status).toBe(503);
  });
});
