// The customer ask box on the booking page (S12, D44). The route in src/app/api/book/[token]/ask/
// is a thin wrapper around askBooking, which takes its storage, limits and model as arguments.
import { z } from "zod/v4";
import { bookingContext, type PublicPage } from "@/lib/booking-ask";
import { view, type BookingDb, type Result } from "./booking-link";
import { questionMessage, type Turn } from "./gateway";
import { checkLimits, type Counter, type LimitsConfig } from "./limits";

/** The model call: system prompt, the question with its context, earlier turns → streamed text. */
export type Streamer = (system: string, user: string, turns: Turn[]) => AsyncIterable<string>;

const Body = z.object({
  question: z.string().trim().min(1).max(300),
  turns: z
    .array(z.object({ question: z.string().max(300), answer: z.string().max(1500) }))
    .max(3)
    .default([]),
});

/**
 * A customer's question about times, answered with a booking screen. The context is built here
 * from the live public page; nothing the browser sends reaches the model except the question
 * and the earlier turns. An inactive link is refused before the limits count anything.
 */
export async function askBooking({
  db,
  counter,
  visitor,
  token,
  body,
  today,
  now,
  config,
  system,
  stream,
}: {
  db: BookingDb;
  counter: Counter;
  visitor: string;
  token: string;
  body: unknown;
  today: string;
  now: Date;
  config: LimitsConfig;
  system: string;
  stream: Streamer;
}): Promise<Result | { status: 200; stream: AsyncIterable<string> }> {
  const page = await view({ db, token, today });
  if (page.status !== 200) return page;
  const parsed = Body.safeParse(body);
  if (!parsed.success) return { status: 400, body: { error: "Bad request" } };

  const limit = await checkLimits({ visitor, counter, now, config });
  if (!limit.ok) {
    const status = limit.reason === "visitor" || limit.reason === "cap" ? 429 : 503;
    return { status, body: { error: "Live answers are paused", reason: limit.reason } };
  }

  const { question, turns } = parsed.data;
  const context = bookingContext(page.body as PublicPage, today);
  return { status: 200, stream: stream(system, questionMessage(context, question), turns) };
}
