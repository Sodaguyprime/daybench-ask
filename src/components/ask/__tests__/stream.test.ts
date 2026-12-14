import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { AskError, streamAsk } from "../stream";

// A real gateway answer recorded in the S0.2 spike (cloud mode, with its wrapper).
const wrapped = readFileSync(join(__dirname, "../../../openui/__tests__/cloud-answer.fixture.txt"), "utf8");

/** A fake fetch that answers with `text` cut into `parts` byte chunks. */
function fakeFetch(text: string, { parts = 5, status = 200 } = {}) {
  const bytes = new TextEncoder().encode(text);
  const size = Math.ceil(bytes.length / parts);
  const body = new ReadableStream<Uint8Array>({
    start(c) {
      for (let i = 0; i < bytes.length; i += size) c.enqueue(bytes.slice(i, i + size));
      c.close();
    },
  });
  return vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => new Response(status === 200 ? body : null, { status }));
}

describe("streamAsk", () => {
  it("posts the question and context to /api/ask", async () => {
    const fetcher = fakeFetch("root = Stack([])");
    await streamAsk({ question: "Who owes me?", context: "ctx", onText: () => {}, fetcher });
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("/api/ask");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({ question: "Who owes me?", context: "ctx", turns: [] });
  });

  it("sends the earlier turns of the conversation, so a follow-up makes sense", async () => {
    const fetcher = fakeFetch("root = Stack([])");
    const turns = [{ question: "What's on tomorrow?", answer: 'root = Stack([DayTimeline("2026-12-15")])' }];
    await streamAsk({ question: "And Friday?", context: "ctx", turns, onText: () => {}, fetcher });
    expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body)).turns).toEqual(turns);
  });

  it("reports growing, unwrapped text as chunks arrive and returns the final answer", async () => {
    const seen: string[] = [];
    const final = await streamAsk({ question: "q", context: "", onText: (t) => seen.push(t), fetcher: fakeFetch(wrapped, { parts: 8 }) });
    expect(final.startsWith("root = Stack(")).toBe(true);
    expect(final).not.toMatch(/openui:|```/);
    expect(seen.length).toBeGreaterThan(2);
    for (const t of seen) expect(t).not.toMatch(/openui:|```/);
    expect(seen.at(-1)).toBe(final);
  });

  it("keeps characters whole when a chunk splits one in the middle", async () => {
    const text = 'root = Text("Café · ٣ jobs")';
    const final = await streamAsk({ question: "q", context: "", onText: () => {}, fetcher: fakeFetch(text, { parts: 23 }) });
    expect(final).toBe(text);
  });

  it("throws an AskError carrying the HTTP status when the server refuses", async () => {
    const err = await streamAsk({ question: "q", context: "", onText: () => {}, fetcher: fakeFetch("", { status: 429 }) }).catch((e) => e);
    expect(err).toBeInstanceOf(AskError);
    expect(err.status).toBe(429);
  });

  // S1.3: the limits (S6.1) say why in the JSON body.
  it.each([
    [429, "visitor"],
    [429, "cap"],
    [503, "off"],
  ])("reads the reason from a %i JSON body (%s)", async (status, reason) => {
    const fetcher = vi.fn(async () => Response.json({ error: "Live answers are paused", reason }, { status }));
    const err = await streamAsk({ question: "q", context: "", onText: () => {}, fetcher }).catch((e) => e);
    expect(err).toMatchObject({ status, reason });
  });

  it("has no reason when the error body isn't JSON", async () => {
    const fetcher = vi.fn(async () => new Response("<html>Bad gateway</html>", { status: 502 }));
    const err = await streamAsk({ question: "q", context: "", onText: () => {}, fetcher }).catch((e) => e);
    expect(err).toBeInstanceOf(AskError);
    expect(err.status).toBe(502);
    expect(err.reason).toBeUndefined();
  });

  it("stops reading and reports nothing more once aborted", async () => {
    const ctrl = new AbortController();
    const onText = vi.fn(() => ctrl.abort());
    const err = await streamAsk({ question: "q", context: "", onText, fetcher: fakeFetch(wrapped, { parts: 8 }), signal: ctrl.signal }).catch((e) => e);
    expect(err.name).toBe("AbortError");
    expect(onText).toHaveBeenCalledTimes(1);
  });
});
