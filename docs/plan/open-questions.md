# Open questions

Answered questions move to `docs/spec/01-decisions.md`.

| # | Question | Who answers | When |
|---|---|---|---|
| ~~Q1~~ | ~~What do the free credits cover?~~ Free plan = gateway calls only. Paid models (Claude included) need credits or BYOK; `gemini-3.6-flash-free` works (D24) | S0.2 | Answered Dec 12 |
| Q2 | "Query components" or "data tools"? **Provisionally query components (D23)**; S0.3 confirms it in the app | S0.3 | Dec 14 |
| ~~Q3~~ | ~~Action syntax and payload~~: `defineAction` + `ActionEvent { type, params, humanFriendlyMessage }` (see `gateway-findings.md` §3) | S0.2 | Answered Dec 12 |
| Q4 | Test seams: confirm the five proposed in `03-architecture.md` | Ammar | Before S0.4 tests |
| Q5 | What's the friend's GitHub username (to add as a collaborator)? | Ammar | Dec 12 |
| ~~Q6~~ | ~~Sample business name~~: **Brightside Home Services** (D20) | Ammar | Answered Dec 12 |
| Q7 | Upstash vs another limit store, once we see the Vercel Marketplace | S6.1 | Dec 16 |
| Q8 | Launch model: stay on the free Gemini (~100 calls/day), add a few dollars of gateway credit for Claude Haiku 5.5, or bring our own Anthropic key? | Ammar | Before S8.1 (Dec 16) |
