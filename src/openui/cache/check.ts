import { createParser } from "@openuidev/lang-core";
import { extractOpenUI } from "../extract";
import { library } from "../library";
import { spelledDates, strayDates } from "./dates";

let parser: ReturnType<typeof createParser> | null = null;

/**
 * What's wrong with a recorded answer, if anything: it must parse against today's component
 * library (so a renamed prop or component shows up here: re-record) and keep no real dates,
 * as ISO dates or in words, since the replay moves dates to the visitor's today.
 * Used by scripts/record-chips.ts and the recordings test, not at runtime.
 */
export function recordingProblems(text: string): string[] {
  parser ??= createParser(library.toJSONSchema());
  const program = extractOpenUI(text);
  if (!program) return ["no OpenUI Lang in the answer"];
  const { root, meta } = parser.parse(program);
  return [
    ...(root ? [] : ["no root component"]),
    ...(meta.incomplete ? ["the answer is cut off"] : []),
    ...meta.unresolved.map((name) => `undefined reference: ${name}`),
    ...meta.errors.map((e) => e.message),
    ...strayDates(text).map((d) => `date with no placeholder: ${d}`),
    ...spelledDates(text).map((d) => `date in words: ${d}`),
  ];
}
