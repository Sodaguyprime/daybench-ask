import OpenAI from "openai";

const BASE_URL = "https://api.thesys.dev/v1";
/** The free gateway model (D24, D25). Override with OPENUI_MODEL. */
const DEFAULT_MODEL = "google/gemini-3.6-flash-free";

let client: OpenAI | null = null;

export type Turn = { question: string; answer: string };
type Message = { role: "system" | "user" | "assistant"; content: string };

/** The chat for one question: system prompt, the earlier turns (oldest first), then the new question. */
export function toMessages(system: string, turns: Turn[], user: string): Message[] {
  return [
    { role: "system", content: system },
    ...turns.flatMap((t): Message[] => [
      { role: "user", content: t.question },
      { role: "assistant", content: t.answer },
    ]),
    { role: "user", content: user },
  ];
}

/** The user message for one question. Shared by /api/ask and the chip recorder, so recordings match live asks. */
export function questionMessage(context: string, question: string): string {
  return `Context index:\n${context}\n\nQuestion: ${question}`;
}

/** Streams the model's text for one question. Server only: the key never reaches the browser. */
export async function* streamAnswer(system: string, user: string, turns: Turn[] = []): AsyncGenerator<string> {
  const apiKey = process.env.THESYS_API_KEY;
  if (!apiKey) throw new Error("THESYS_API_KEY is not set");
  client ??= new OpenAI({ apiKey, baseURL: BASE_URL });
  const stream = await client.chat.completions.create({
    model: process.env.OPENUI_MODEL || DEFAULT_MODEL,
    stream: true,
    messages: toMessages(system, turns, user),
  });
  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content;
    if (text) yield text;
  }
}
