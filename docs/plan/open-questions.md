# Open questions

Answered questions move to `docs/spec/01-decisions.md`.

| # | Question | Who answers | When |
|---|---|---|---|
| ~~Q1~~ | ~~What do the free credits cover?~~ Free plan = gateway calls only. Paid models (Claude included) need credits or BYOK; `gemini-3.6-flash-free` works (D24) | S0.2 | Answered Dec 12 |
| Q2 | "Query components" or "data tools"? **Provisionally query components (D23)**; S0.3 confirms it in the app | S0.3 | Dec 14 |
| ~~Q3~~ | ~~Action syntax and payload~~: `defineAction` + `ActionEvent { type, params, humanFriendlyMessage }` (see `gateway-findings.md` §3) | S0.2 | Answered Dec 12 |
| ~~Q4~~ | ~~Test seams~~: 1 actions, 2 queries, 3 context index, 6 answer unwrapping now; 4 limits and 5 cache replay in S6 | Ammar | Answered Dec 12 |
| ~~Q5~~ | ~~Friend's GitHub username~~: **Mohanad2439** (Mohanad Moawia), invited with write access Dec 13 | Ammar | Answered Dec 13 |
| ~~Q6~~ | ~~Sample business name~~: **Brightside Home Services** (D20) | Ammar | Answered Dec 12 |
| Q7 | Upstash vs another limit store, once we see the Vercel Marketplace | S6.1 | Dec 16 |
| ~~Q8~~ | ~~Launch model~~: the free Gemini, no paid keys (D25) | Ammar | Answered Dec 12 |
