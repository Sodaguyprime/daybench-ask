import { extractOpenUI } from "@/openui/extract";

/** The server refused or failed. `status` lets the screen say why (429 = rate limited, from S6). */
export class AskError extends Error {
  constructor(public status: number) {
    super(`HTTP ${status}`);
    this.name = "AskError";
  }
}

type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

/**
 * Asks `/api/ask` and reads the streamed OpenUI Lang. `onText` gets the answer so far,
 * already unwrapped, each time it grows. Resolves with the final text. Aborting `signal`
 * stops reading and rejects with an AbortError.
 */
export async function streamAsk({
  question,
  context,
  onText,
  signal,
  fetcher = fetch,
}: {
  question: string;
  context: string;
  onText: (text: string) => void;
  signal?: AbortSignal;
  fetcher?: Fetcher;
}): Promise<string> {
  const res = await fetcher("/api/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, context }),
    signal,
  });
  if (!res.ok || !res.body) throw new AskError(res.status);

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let raw = "";
  let shown = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      signal?.throwIfAborted(); // checked after the wait: an abort during it must not report more text
      if (done) break;
      raw += value;
      const text = extractOpenUI(raw, { streaming: true });
      if (text !== shown) onText((shown = text));
    }
  } finally {
    reader.cancel().catch(() => {});
  }
  const final = extractOpenUI(raw);
  if (final !== shown) onText(final);
  return final;
}
