import { translate, type Lang, type TKey } from "@/lib/i18n";
import { fillDates } from "./dates";
import recorded from "./recordings.json";

/**
 * Cached chip answers (S6.2): the real gateway answer to each suggestion chip, recorded
 * once by scripts/record-chips.ts and replayed by /api/ask for free, even past the limits.
 */
export type Recordings = {
  /** The day the answers were recorded (dates in them are placeholders, see dates.ts). */
  recordedOn: string;
  model: string;
  /** Chip text key → the answer in each language. */
  answers: Partial<Record<TKey, Record<Lang, string>>>;
};

const RECORDINGS = recorded as Recordings;

/**
 * The recorded answer when `question` is a chip's text in the visitor's language, with the
 * visitor's dates filled in; null for anything else. Language and today come from the
 * context index the browser sent (src/openui/context.ts).
 */
export function cachedAnswer(question: string, context: string, recordings: Recordings = RECORDINGS): string | null {
  const lang = /^lang: (en|ar)$/m.exec(context)?.[1] as Lang | undefined;
  const today = /^today: (\d{4}-\d{2}-\d{2})\b/m.exec(context)?.[1];
  if (!lang || !today) return null;
  const q = question.trim();
  for (const [key, answer] of Object.entries(recordings.answers) as [TKey, Record<Lang, string>][]) {
    if (translate(lang, key) === q) return fillDates(answer[lang], today, lang);
  }
  return null;
}
