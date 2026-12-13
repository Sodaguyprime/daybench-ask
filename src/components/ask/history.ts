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
