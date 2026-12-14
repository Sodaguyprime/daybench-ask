import { AskError } from "./stream";

/**
 * limited: this visitor used today's live questions · cap: everyone did (daily cap) ·
 * paused: live answers switched off (ASK_LIVE=0) · error: anything else, worth a Retry.
 */
export type ErrorKind = "limited" | "cap" | "paused" | "error";

/** Which edge state a failed ask shows. Only plain errors offer Retry; the rest point to the chips. */
export function errorState(e: unknown): { kind: ErrorKind; retry: boolean } {
  if (e instanceof AskError) {
    if (e.status === 429) return { kind: e.reason === "cap" ? "cap" : "limited", retry: false };
    if (e.status === 503 && e.reason === "off") return { kind: "paused", retry: false };
  }
  return { kind: "error", retry: true };
}
