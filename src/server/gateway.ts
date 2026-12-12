import OpenAI from "openai";

const BASE_URL = "https://api.thesys.dev/v1";
/** The free gateway model (D24, D25). Override with OPENUI_MODEL. */
const DEFAULT_MODEL = "google/gemini-3.6-flash-free";

let client: OpenAI | null = null;

/** Streams the model's text for one question. Server only: the key never reaches the browser. */
export async function* streamAnswer(system: string, user: string): AsyncGenerator<string> {
  const apiKey = process.env.THESYS_API_KEY;
  if (!apiKey) throw new Error("THESYS_API_KEY is not set");
  client ??= new OpenAI({ apiKey, baseURL: BASE_URL });
  const stream = await client.chat.completions.create({
    model: process.env.OPENUI_MODEL || DEFAULT_MODEL,
    stream: true,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });
  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content;
    if (text) yield text;
  }
}
