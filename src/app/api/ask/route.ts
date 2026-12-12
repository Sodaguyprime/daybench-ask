import { z } from "zod/v4";
import { SYSTEM_PROMPT } from "@/openui/system-prompt.generated";
import { streamAnswer } from "@/server/gateway";

const Body = z.object({
  question: z.string().trim().min(1).max(500),
  // The compact context index built in the browser (src/openui/context.ts).
  context: z.string().max(4000),
});

/** Question in, OpenUI Lang out, streamed as plain text. Limits and cached chips come in S6. */
export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Bad request" }, { status: 400 });
  const { question, context } = body.data;

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const text of streamAnswer(SYSTEM_PROMPT, `Context index:\n${context}\n\nQuestion: ${question}`)) {
          controller.enqueue(encoder.encode(text));
        }
        controller.close();
      } catch (e) {
        console.error("[ask] gateway failed:", e instanceof Error ? e.message : e);
        controller.error(e);
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
