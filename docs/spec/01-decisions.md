# 01 · Decisions

Append-only. When something changes, add a new line that replaces the old one; don't delete the old one. Format: date, decision, why.

| # | Date | Decision | Why |
|---|---|---|---|
| D1 | 2026-12-12 | Track: **Application** | Daybench is a real tool people reopen, which is exactly what this track judges |
| D2 | 2026-12-12 | Product: **Daybench Ask**, keeping the Daybench name | The hackathon doubles as marketing for the real product |
| D3 | 2026-12-12 | A separate public repo, `Sodaguyprime/daybench-ask`, **public from day one** | Build in public; the repo link is required anyway |
| D4 | 2026-12-12 | Copy **only demo-mode code** from Daybench. No Supabase, auth, packaging or license code. | The real Daybench is meant to be resold; a public repo must not leak it |
| D5 | 2026-12-12 | Framework: **Next.js 16 + Tailwind 4 + TypeScript**, same as Daybench | Reuse components; an API route keeps the gateway key on the server |
| D6 | 2026-12-12 | Model: **OpenUI Gateway first** | Free credits; it repairs broken OpenUI Lang while streaming; we need to learn its limits (Section 0.2) |
| D7 | 2026-12-12 | Launch scope: **all four areas**: schedule, money, customers, staff documents | Breadth shows it's an app, not a one-trick demo |
| D8 | 2026-12-12 | Layout: **ask-first home, normal pages kept** in the sidebar | Generated screens are the star; the pages prove it's real and act as a fallback |
| D9 | 2026-12-12 | Button taps **change the demo data** (in the browser) | Strongest proof that OpenUI "does real work" |
| D10 | 2026-12-12 | **One screen at a time** with a small back stack, not a feed | Feels like an app; the rules warn against chat windows |
| D11 | 2026-12-12 | Input: **typing, suggestion chips and voice** | Chips let voters try it instantly; voice is great in the video |
| D12 | 2026-12-12 | Sample business: **generic, in USD** | Global judges shouldn't have to think about rials |
| D13 | 2026-12-12 | Language: **English for the demo and video**, but the code keeps EN/AR and RTL support | Arabic comes after the hackathon |
| D14 | 2026-12-12 | Look: **"soft & rounded" cozy restyle**. Same layout and responsiveness, rearranged and re-skinned so it isn't the same-looking app | Ammar likes the current UI; it should feel new, not be rebuilt |
| D15 | 2026-12-12 | Design skills: impeccable → design-taste → frontend-design + emil-design-eng → motion-framer → impeccable review | Ammar's chosen stack; design-taste's reference-derived system wins conflicts |
| D16 | 2026-12-12 | Credit safety: **per-visitor rate limit, cached answers for chips, daily spending cap** | Voters on a public link could burn the free credits |
| D17 | 2026-12-12 | Hosting: **Vercel** | Easiest for Next.js; a non-commercial hackathon demo is fine on Hobby |
| D18 | 2026-12-12 | WhatsApp: **after** the web app is done | Meta setup is risky; it must not block the main entry |
| D19 | 2026-12-12 | Two people work in parallel using sections, issues as locks, branch-per-section, PRs into `main`, and one log file per session | Nobody blocks or overwrites the other |
| D20 | 2026-12-12 | Sample business: **Brightside Home Services** (USD, Mon–Fri, 5 staff, 40 customers, $15k monthly target, payroll on the 28th) | Answers Q6; payroll at month end so "how's this month going?" doesn't show a fake loss early in the month |
| D21 | 2026-12-12 | English uses **`en-US` when the currency is USD**, and `en-GB` for the Gulf currencies | "$4,833.00" and US dates for a dollar business; Daybench's Gulf behaviour is unchanged |
| D22 | 2026-12-12 | The lapsed customers (Marcus Johnson, Elena Rossi) are also the top customers by job count | "Your best customer hasn't booked in 70 days" is a stronger demo moment |
| D23 | 2026-12-12 | Gateway **cloud mode** with **query components and custom actions** (`defineAction`); no OpenUI Query/Mutation | Cloud mode keeps repair and our actions but drops Query/Mutation; the spike showed the model picks the right components and params (see `gateway-findings.md`) |
| D24 | 2026-12-12 | Development model: **`google/gemini-3.6-flash-free`**, read from `OPENUI_MODEL` | It's the only model our Free key can call without credits; about 2 s per screen and valid output. The launch model is Q8. |
| D25 | 2026-12-12 | Launch model: **stay on the free `google/gemini-3.6-flash-free`**, with no paid keys. Each developer uses their own free key; S6 cached chips and the daily cap protect the public link. | Ammar wants it free. If it's ever cut off: the $100 hackathon credits after acceptance, or Google AI Studio's free tier in local mode. |
| D26 | 2026-12-12 | Design anchor: **Craft** (craft.do). Pieces: Cal.com's calendar structure, Daybridge's colour-coded blocks. | Ammar's pick (S7.1) |
| D27 | 2026-12-12 | Actions are fired by **our own component buttons** (`useTriggerAction` with `{type, params}`) into a Zod-checked registry (`src/openui/actions.ts`), not written by the model. `ask` is reserved for follow-up questions. Refines D23. | Confirmed in S0.3: the model never needs to write `@action(...)`, so it can't invent payloads; tested at `dispatch` |
| D28 | 2026-12-12 | The system prompt is **generated at build time** (`npm run prompt` → `src/openui/system-prompt.generated.ts`, run by `predev`/`prebuild`, checked by a test). | `@openuidev/react-lang` calls `createContext`, which the server build of React used by route handlers doesn't have |
| D29 | 2026-12-12 | The context index uses **short aliases** (`s1` staff, `v1` services, `c1` customers = 1-based array position), resolved with `resolveAlias`. | Demo ids are 36-char UUIDs: about 2,000 extra chars per question and easy to miscopy. Demo index is 1,030 chars (budget 2,500) |
| D30 | 2026-12-12 | Actions that change data **return an `undo`** (`ActionResult` in `src/openui/define.ts`), called with a fresh context. The S1.1 toast offers **Undo** only when there is one. `addPayment` now returns the new id; `markPaid` is the first undoable action. | Undo is a product requirement (S1.1); each action knows best how to reverse itself, and a whole-store snapshot would also wipe changes made after it. Proposed by Mohanad in S1.1; Ammar to confirm in PR review |
| D31 | 2026-12-13 | `assignJob` **creates a new booking** in a free slot (staff, customer, service, date, start) for the service's minimum hours. StaffAvailability pre-fills service and customer from aliases and asks for the rest inline. | Ammar's pick in S2. "Who's free for an AC job?" names no customer, and every demo job already has staff, so reassigning had nothing to act on |
| D32 | 2026-12-13 | Components must treat a **`null` prop as left out**. The model writes `null` to skip an optional positional prop (`JobCard("2026-12-15", "s4", null, "c9")`), and props aren't Zod-checked at render. | Found live in S2: `findJob` crashed on `null.startsWith` |
