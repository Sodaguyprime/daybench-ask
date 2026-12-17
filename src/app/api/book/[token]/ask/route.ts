// The customer ask box (S12, D44): a question in, a booking screen out, streamed as plain text.
// All the logic is in src/server/booking-ask.ts; this wires in Redis, the limits and the model.
import { BOOKING_SYSTEM_PROMPT } from "@/openui/booking/system-prompt.generated";
import { askBooking } from "@/server/booking-ask";
import { getBookingDb } from "@/server/booking-link";
import { streamAnswer } from "@/server/gateway";
import { getCounter, readLimitsConfig, visitorHash } from "@/server/limits";

const VISITOR_COOKIE = "ask_vid"; // the same cookie as /api/ask

export async function POST(request: Request, ctx: RouteContext<"/api/book/[token]/ask">) {
  const { token } = await ctx.params;
  const body = await request.json().catch(() => null);
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  const cookie = request.headers.get("cookie")?.match(new RegExp(`(?:^|;\\s*)${VISITOR_COOKIE}=([\\w-]{1,64})`))?.[1] ?? "";
  const headers = new Headers({ "Cache-Control": "no-store" });

  let res;
  try {
    res = await askBooking({
      db: getBookingDb(),
      counter: getCounter(),
      // Own per-visitor count, apart from the owner demo's; the daily cap is shared (D44).
      visitor: visitorHash(ip, `book-ask:${cookie}`),
      token,
      body,
      today: new Date().toISOString().slice(0, 10),
      now: new Date(),
      config: readLimitsConfig(),
      system: BOOKING_SYSTEM_PROMPT,
      stream: streamAnswer,
    });
  } catch (e) {
    // Redis down: fail closed, as /api/ask does. The page's normal picker keeps working.
    console.error("[book-ask] failed:", e instanceof Error ? e.message : e);
    return Response.json({ error: "Live answers are paused", reason: "unavailable" }, { status: 503, headers });
  }
  if (!("stream" in res)) return Response.json(res.body, { status: res.status, headers });

  const answer = res.stream;
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const text of answer) controller.enqueue(encoder.encode(text));
        controller.close();
      } catch (e) {
        console.error("[book-ask] gateway failed:", e instanceof Error ? e.message : e);
        controller.error(e);
      }
    },
  });
  headers.set("Content-Type", "text/plain; charset=utf-8");
  return new Response(stream, { headers });
}
