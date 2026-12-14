// Back/Forward through recent answers. Each answer keeps the OpenUI Lang text it
// streamed, so going back replays that text with no new model call. The components
// still read live data, so a replayed screen shows today's numbers.

export type Answer = { question: string; text: string };

/** `index` is the answer on screen; -1 is the ask home. */
export type History = { entries: Answer[]; index: number };

export const HISTORY_MAX = 10;

export const emptyHistory = (): History => ({ entries: [], index: -1 });

export const current = (h: History): Answer | null => h.entries[h.index] ?? null;
export const canBack = (h: History) => h.index >= 0;
export const canForward = (h: History) => h.index < h.entries.length - 1;

/** A new answer: anything ahead of the one on screen is dropped, like a browser. */
export function push(h: History, answer: Answer): History {
  const entries = [...h.entries.slice(0, h.index + 1), answer].slice(-HISTORY_MAX);
  return { entries, index: entries.length - 1 };
}

export const back = (h: History): History => (canBack(h) ? { ...h, index: h.index - 1 } : h);
export const forward = (h: History): History => (canForward(h) ? { ...h, index: h.index + 1 } : h);

/** Replaces the text of the answer on screen (used while it streams). */
export function setText(h: History, text: string): History {
  if (h.index < 0) return h;
  const entries = h.entries.slice();
  entries[h.index] = { ...entries[h.index], text };
  return { ...h, entries };
}

/** One earlier question and the screen it got, sent with a follow-up so the model knows what "that" means. */
export type Turn = { question: string; answer: string };

export const TURNS_MAX = 3;
export const TURN_MAX_CHARS = 1500;

/**
 * The conversation so far: answers up to the one on screen (a question asked from the
 * home starts fresh), the last few that got an answer, each trimmed.
 */
export function turnsFor(h: History): Turn[] {
  return h.entries
    .slice(0, h.index + 1)
    .filter((e) => e.text)
    .slice(-TURNS_MAX)
    .map((e) => ({ question: e.question, answer: e.text.slice(0, TURN_MAX_CHARS) }));
}

/**
 * The turns a new question sends: the conversation so far; for a retry, the conversation
 * before the answer it replaces; for a suggestion chip, none, since a chip question stands
 * alone and is answered from its recording (S6.2).
 */
export function turnsToSend(h: History, { replace = false, fresh = false } = {}): Turn[] {
  if (fresh) return [];
  return turnsFor(replace ? back(h) : h);
}
