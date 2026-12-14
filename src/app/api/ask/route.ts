import { z } from "zod/v4";
import { SYSTEM_PROMPT } from "@/openui/system-prompt.generated";
import { cachedAnswer } from "@/openui/cache";
import { replay } from "@/openui/cache/replay";
import { questionMessage, streamAnswer } from "@/server/gateway";
import { checkLimits, getCounter, readLimitsConfig, visitorHash } from "@/server/limits";

const VISITOR_COOKIE = "ask_vid";

/** The visitor's cookie id, minting one (and its Set-Cookie header) on the first visit. */
function visitorCookie(request: Request): { id: string; setCookie?: string } {
  const match = request.headers.get("cookie")?.match(new RegExp(`(?:^|;\\s*)${VISITOR_COOKIE}=([\\w-]{1,64})`));
  if (match) return { id: match[1] };
  const id = crypto.randomUUID();
  return { id, setCookie: `${VISITOR_COOKIE}=${id}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax; Secure` };
}

const Body = z.object({
  question: z.string().trim().min(1).max(500),
  // The compact context index built in the browser (src/openui/context.ts).
  context: z.string().max(4000),
  // Earlier questions and answers in this conversation, so follow-ups make sense (sent by useAsk).
  turns: z
    .array(z.object({ question: z.string().max(500), answer: z.string().max(1500) }))
    .max(3)
    .default([]),
});

/** Question in, OpenUI Lang out, streamed as plain text. Chips are answered from recordings first (S6.2). */
export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Bad request" }, { status: 400 });
  const { question, context, turns } = body.data;

  // A chip asked fresh is replayed from its recording (S6.2): free, and it works past every limit.
  // Mid-conversation the answer depends on the earlier turns, so it goes to the model.
  const cached = turns.length === 0 ? cachedAnswer(question, context) : null;
  if (cached !== null) {
    return new Response(replay(cached, { signal: request.signal }), {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Ask-Source": "cache" },
    });
  }

  // Limits (S6.1): kill switch, per-visitor limit, daily cap. Fails closed if Redis is down.
  const cookie = visitorCookie(request);
  const headers = new Headers({ "Cache-Control": "no-store" });
  if (cookie.setCookie) headers.append("Set-Cookie", cookie.setCookie);
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  let limit;
  try {
    limit = await checkLimits({ visitor: visitorHash(ip, cookie.id), counter: getCounter(), now: new Date(), config: readLimitsConfig() });
  } catch (e) {
    console.error("[ask] limits failed:", e instanceof Error ? e.message : e);
    limit = { ok: false, reason: "unavailable" } as const;
  }
  if (!limit.ok) {
    const status = limit.reason === "visitor" || limit.reason === "cap" ? 429 : 503;
    return Response.json({ error: "Live answers are paused", reason: limit.reason }, { status, headers });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const text of streamAnswer(SYSTEM_PROMPT, questionMessage(context, question), turns)) {
          controller.enqueue(encoder.encode(text));
        }
        controller.close();
      } catch (e) {
        console.error("[ask] gateway failed:", e instanceof Error ? e.message : e);
        controller.error(e);
      }
    },
  });
  headers.set("Content-Type", "text/plain; charset=utf-8");
  return new Response(stream, { headers });
}
