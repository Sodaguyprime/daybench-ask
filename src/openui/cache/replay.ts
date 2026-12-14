/**
 * A recorded answer played back as a byte stream, a few characters at a time,
 * so a cached chip still streams in like a live answer (03-architecture.md).
 */
export function replay(
  text: string,
  { chunkSize = 12, delayMs = 30, signal }: { chunkSize?: number; delayMs?: number; signal?: AbortSignal } = {},
): ReadableStream<Uint8Array> {
  // Split by code point, so an emoji or other surrogate pair is never cut in half.
  const chars = Array.from(text);
  const encoder = new TextEncoder();
  let i = 0;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (i > 0 && delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));
      if (signal?.aborted || i >= chars.length) return controller.close();
      controller.enqueue(encoder.encode(chars.slice(i, i + chunkSize).join("")));
      i += chunkSize;
    },
  });
}
