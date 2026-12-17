import { extractOpenUI } from "@/openui/extract";
import type { Turn } from "./history";

/** The server refused or failed. `status` and the limits' `reason` (S6.1) let the screen say why (S1.3). */
export class AskError extends Error {
  constructor(
    public status: number,
    public reason?: string,
  ) {
    super(reason ? `HTTP ${status} (${reason})` : `HTTP ${status}`);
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
  turns = [],
  onText,
  signal,
  fetcher = fetch,
  url = "/api/ask",
}: {
  question: string;
  context: string;
  /** Earlier questions and answers in this conversation, oldest first. */
  turns?: Turn[];
  onText: (text: string) => void;
  signal?: AbortSignal;
  fetcher?: Fetcher;
  /** S12: the booking page's ask box posts to /api/book/<token>/ask. */
  url?: string;
}): Promise<string> {
  const res = await fetcher(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, context, turns }),
    signal,
  });
  if (!res.ok || !res.body) {
    const body: unknown = await res.json().catch(() => null);
    const reason = body && typeof body === "object" && "reason" in body && typeof body.reason === "string" ? body.reason : undefined;
    throw new AskError(res.status, reason);
  }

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
