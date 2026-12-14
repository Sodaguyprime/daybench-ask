# 2026-12-14 · S1 fixes after testing (ask bar, follow-ups) · Mohanad

## Done
- **Ask bar** (`ask-bar.tsx`): no square outline around the text (the global `:focus-visible` outline is unlayered, so the input uses `focus-visible:outline-none!`; the bar's own ring still shows focus). Rounder: bar `rounded-3xl`, button `rounded-2xl`.
- **Follow-up questions**: each ask now sends the last 3 turns of the conversation on screen (`turnsFor` in `history.ts`, trimmed to 1500 chars); `/api/ask` accepts `turns` and `gateway.ts` sends them as earlier messages (`toMessages`). Asking from Home starts fresh. New rule in `states-library.ts`. Tests: `turnsFor` (3), `streamAsk` turns (1), `toMessages` (2).
- Live: "What's on tomorrow?" then "And on Friday?" → Friday's `DayTimeline`. Suite 164/164 (this branch, without voice), `tsc`, `eslint` clean.

## Not done / next
- **Voice (S1.2) is not in this branch.** It stays on `s1.2-voice` while it's reworked: Chrome on Windows got no words in testing, and the gateway refuses audio on the free model (`400 Audio input is not supported`), so server transcription through it is out.

## Heads-up for the other person
- Files outside S1: `src/app/api/ask/route.ts` (`turns` in the body), `src/server/gateway.ts` (`toMessages`, optional `turns`).

## Time
- About 1 h.
