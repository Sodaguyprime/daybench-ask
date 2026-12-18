# Build plan: sections

How to read this:
- A **section** is a piece of work one person can claim. Its **subsections** run in the order listed.
- **Same sitting** means one person does all of those subsections in one go, because splitting them would mean handing over half-working code.
- **Needs** lists the sections that must be **Done** (merged into `main`) before you start.
- **Owns** lists the files you may change freely. Anything else follows the "shared files" rule in `AGENTS.md`.
- Every section ends with a log entry, a STATUS update and a PR (see `AGENTS.md`).

Deadline: submit by **Dec 20** (Oman time). Feature freeze is the **end of Dec 18**.

---

## S0 · Foundation
The base everything else stands on. Mostly one person, but 0.2 and S7.1 can run alongside 0.1.

### S0.1 · Scaffold from Daybench's demo code
**Needs:** none. **Owns:** everything (it's the first commit of the app).
- Make a Next 16 app matching Daybench's versions (see `03-architecture.md`, "Stack"), with ESLint and Vitest.
- Copy only the allowed files (see `03-architecture.md`, "What we reuse"). Make the store demo-only and delete every Supabase path.
- Rewrite `demo.ts` for a **generic USD home-services business** with the story moments listed in `02-product.md`, "Demo data".
- The normal pages work. `npm run lint`, `npm run typecheck` and `npm test` all pass.
- **Done when:** the app runs locally with the sample data, and there's no Supabase or auth code in the repo (`grep -ri supabase src` returns nothing).

### S0.2 · Gateway spike (can run alongside 0.1)
**Needs:** none. **Owns:** `.scratch/`, `docs/spec/gateway-findings.md`.
- Create the key (`npx @openuidev/cli@latest generate-api-key`). Find out which models are available, including whether Claude models are, and what the **free credits** cover: total, per-request cost, rate limits and expiry.
- Send a tiny custom library prompt and measure time to first token, total time and tokens for a typical screen.
- Check what an action looks like in OpenUI Lang and in `onAction`'s payload, and how custom actions are declared.
- **Done when:** `gateway-findings.md` answers all of the above, recommends a model, and `OPENUI_MODEL` is decided in `01-decisions.md`.

### S0.3 + S0.4 · End-to-end pipeline and conventions (same sitting)
**Needs:** S0.1 and S0.2. **Owns:** `src/app/api/ask/`, `src/server/gateway.ts`, `src/openui/` (except `domains/<area>/`).
- **0.3** `/api/ask` streams from the gateway. A bare test page renders with `<Renderer>`. One `core` component (`Heading`) and one demo action round-trip into the store. Decide between "query components" and "data tools" (see `03-architecture.md`) and record it as a decision.
- **0.4** Lock the conventions so the domain sections can run in parallel:
  - The `library.ts`, `actions.ts` and `prompt.ts` registration pattern: one import line per domain.
  - Build all of `domains/core/` (Stack, Grid, Heading, Text, Stat, Badge, Callout, EmptyState, FollowUpChips).
  - Write `context.ts` (the compact context index).
  - Write `docs/plan/domain-recipe.md`: the step-by-step guide for adding a component, a query, an action, rules and evals, with one worked example.
  - **Agree on the test seams with Ammar** before writing tests.
- **Done when:** a question to `/api/ask` streams a `core`-only screen, one action changes the store, and `domain-recipe.md` exists.

---

## S1 · Ask experience
**Needs:** S0.

### S1.1 · Ask home, answer view and history
**Owns:** `src/app/app/page.tsx` (was `(app)`, moved under `/app` by S11), `src/components/ask/`.
- Ask bar (Enter submits, Esc clears), chip row (static list for now), "today" strip.
- Answer view: question pill, streaming `Renderer`, skeletons, follow-up chips, Back/Forward stack (about 10 screens, replayed from stored text).
- Toast with **Undo** for mutations.
- **Done when:** asking, streaming, Back/Forward and the toasts all work on phone and desktop.

### S1.2 · Voice input (can be split from 1.1, but must come after it) · **Cut (D38)**
**Owns:** `src/components/ask/voice-*`.
- Mic button using the Web Speech API: live transcript in the bar, sent on pause, hidden when unsupported, with clear permission and error states.

### S1.3 · Edge states (can be split from 1.1, but must come after it)
**Owns:** `src/components/ask/states-*`, rules in `src/openui/prompt.ts`.
- Off-topic, nothing found, ambiguous (pick a card), gateway error with Retry and cached chips, rate-limited.

---

## S2–S5 · The four areas (all four can run in parallel)
Each **needs S0** (not S1: test on the bare page from 0.3 until S1.1 lands). Each follows `docs/plan/domain-recipe.md` and **owns only `src/openui/domains/<area>/`**, plus one registration line in each of the shared files.

Every area section is **same sitting**, in this order:
1. **Queries**: pure functions over the store, with tests.
2. **Components**: Zod props, reading live data with `useStore`, tokens only, RTL-safe.
3. **Actions**: registered handlers with Zod payloads, with tests.
4. **Rules and evals**: `rules.md` (when to use which component, plus good OpenUI Lang examples) and `evals.md` (8–10 questions with the screen you'd expect). Run them against the gateway and fix what breaks.

| Section | Area | Components and actions (see `02-product.md`) |
|---|---|---|
| **S2** | Schedule & availability | DayTimeline, StaffAvailability, JobCard, WeekStrip · assignJob, rescheduleJob, cancelJob, completeJob |
| **S3** | Money | ProfitSummary, IncomeChart, ExpenseBreakdown, UnpaidList · markPaid, logExpense, sendPaymentReminder |
| **S4** | Customers | CustomerList, CustomerCard, RebookSheet · rebookCustomer, addCustomerNote |
| **S5** | Staff documents | DocumentExpiryList, StaffCard · markDocumentRenewed, sendDocumentReminder |

S2 is the biggest. If one person takes S2, the other can take S3 and S5 or S4 and S5.

---

## S6 · Credit safety

### S6.1 · Rate limit, daily cap and kill switch
**Needs:** S0.3. **Owns:** `src/server/limits.ts`, the limits part of `/api/ask`.
- Upstash setup, the per-visitor limit, the daily cap and `ASK_LIVE`, with tests on a fake clock and a fake Redis.

### S6.2 · Cached chip answers
**Needs:** S1.1 and **all of S2–S5 merged**, because recordings have to use the final components. **Owns:** `src/openui/cache/`, `scripts/record-chips.ts`.
- Choose the final chips (6), record each real answer, replay them from `/api/ask` with chunk timing, and add a test that the replay matches the recording.
- Re-record whenever a component's props change after this.

---

## S7 · Cozy restyle (see `04-design.md`)

### S7.1 · References and BRAND.md (no code, can start on day 1)
**Needs:** none. **Owns:** `docs/spec/BRAND.md`.
- impeccable audit notes, then design-taste: reference sites, extracted styles and BRAND.md (fonts, colour tokens, radii, shadows, motion).

### S7.2 + S7.3 · Tokens, then rearranging the shell (same sitting)
**Needs:** S7.1, S0.1 and S1.1. **Owns:** `globals.css`, `src/components/ui.tsx`, `app-shell.tsx`, the layout in `src/components/ask/`.
- 7.2: put BRAND.md into the Tailwind `@theme` tokens and load the fonts. Domain components inherit them automatically, because they use tokens only.
- 7.3: rearrange the shell, Ask home and answer view (see the ideas in `04-design.md`), checked at all breakpoints.

### S7.4 · Motion
**Needs:** S7.3. Streaming reveal, screen transitions, chip and mic micro-interactions, and reduced-motion support.

### S7.5 · Review
**Needs:** S7.4 and S2–S5. An impeccable review pass across every area's components, then fix what it finds.

---

## S8 · Launch (see `05-launch.md`)

### S8.1 · Deploy
**Needs:** S6.1. Vercel project, environment variables, Upstash connected, works in a private window. It can go up early (Dec 16) and redeploy on every merge.

### S8.2 · QA and evals (Dec 19)
**Needs:** everything else. Run every area's `evals.md` against production, test phone and desktop, test cache-only mode, then fix or cut.

### S8.3 · README, video, post and submit (Dec 19–20)
README with a GIF, record and edit the video, publish the post, submit the form.

---

## S10 · Online booking link (added Dec 14)

**Needs:** S2, S6.1. **Owns:** `src/lib/booking-link.ts`, `src/server/booking-link.ts`, `src/app/api/book/`, `src/app/book/`, `src/components/booking-link-*.tsx`, plus small marked additions to `types.ts`, `store.tsx`, `demo.ts`, `i18n.ts`, the settings page and the app layout.
- The owner turns on a shareable booking page at `/book/<token>`. Customers pick a service, a day and a time and leave their name and phone, and the booking appears in the dashboard.
- Settings gets **Online bookings per day**, which sets and changes how many bookings a day the page allows.
- Seams (agreed Dec 14): `openSlots` (pure), the `/api/book` handlers on an in-memory db, and `importRequests` (pure).

---

## S11 · Landing page with a live demo (added Dec 16, planned for Dec 17)

**Needs:** S6.2, S7.5, S8.1. **Owns:** the landing route and `src/components/landing/`.
- The shared link opens on a short landing page whose hero *is* the demo: an ask box with the six chips, each streaming its cached answer in place (free, works with `ASK_LIVE=0`). Below it, how it works (ask → screen → tap → data changes) and **Open the full app**.
- Follows `BRAND.md`; no mock screenshots.
- **Open before starting:** routing. Either the landing takes `/` and the app moves under `/app` (every nav link changes), or the app stays at `/` and the landing lives at `/welcome` (the shared link must be `/welcome`). Leaning `/` + `/app`; count the nav links first.
- Before any code: ask Ammar which design skills to use (global CLAUDE.md, "Building Websites").

---

## S12 · Customer ask box on the booking page (added Dec 17)

**Pitch:** OpenUI on both sides: the owner asks and gets a working screen, the customer asks and gets a booking screen.

**Needs:** S10 (and S8 on `s8-optimizations`, PR #34, since this branch stacks on it). **Owns:** `src/lib/booking-ask.ts`, `src/openui/booking/`, `src/app/api/book/[token]/ask/`, `src/components/booking-ask*.tsx`, plus small marked additions to `booking-link-page.tsx`, `i18n.ts` and `scripts/build-prompt.ts`.

The customer types what suits them ("I'm free next Thursday 11 to 12, AC service") and the model picks the screen. It only passes parameters (service alias, date, hour); components compute times from the page's live open slots, and tapping a time fills the existing booking form, so `book()` still checks every booking on the server.

| Customer types | Screen |
|---|---|
| A time that's open | `ConfirmSlot`: that exact time, one tap fills the form |
| A time that's taken | `ClosestTimes`: the nearest open times to the wish, each tappable |
| A range ("any morning this week", "weekends only") | `OpenTimes`: only matching open times, grouped by day |
| An unclear service | `PickService` and the times for the chosen one |
| Nothing fits | `NoMatch`: says so, offers the next opening and the normal picker |

- **S12.1 · Time logic (tested).** Pure functions in `src/lib/booking-ask.ts`: `matchTimes`, `closestTimes`, `bookingContext` (the model's context, built from the public page only).
- **S12.2 · Server (tested).** `askBooking` in `src/server/booking-ask.ts`: context built on the server from the live page (never sent by the browser), the S6.1 limits with a separate per-visitor count and the shared daily cap.
- **S12.3 · Customer library (browser-checked).** The components above, their rules, `evals.md`, the generated booking system prompt, the thin `POST /api/book/<token>/ask` route (it needs that prompt), and the box on the booking page.
- **S12.4 · Edges and Arabic.** Limit and error states fall back to the normal picker; Arabic strings and RTL; example chips under the box.
- Voice stays cut (D38).
- Seams (agreed Dec 17): `matchTimes`, `closestTimes` and `bookingContext` (pure), and the `askBooking` handler on an in-memory db with a fake streamer.

---

## S9 · After the hackathon
- WhatsApp channel (`@openuidev/channels`, Meta Cloud API), including WhatsApp booking for GCC customers
- Email inbox link: the agent reads the owner's booking emails, spots likely bookings, and offers them as online bookings (nice to have; feasibility not checked)
- Arabic demo and RTL pass on generated screens
- Pinning screens to Home

---

## Suggested timeline for two people

| Day | Ammar | Friend |
|---|---|---|
| Dec 12–13 | S0.1 | S0.2, then S7.1 |
| Dec 13–14 | S0.3 + S0.4 | S7.1 (finish) |
| Dec 14–15 | S1.1 | S2 (schedule) |
| Dec 15–16 | S3 (money) | S2 (finish), then S6.1 + S8.1 |
| Dec 16–17 | S4 (customers) | S5 (documents), then S1.2 voice |
| Dec 17–18 | S7.2 + S7.3, S7.4 | S1.3 edge states |
| Dec 18 | **Freeze.** S7.5 review | S6.2 cached chips |
| Dec 19 | S8.2 QA | S8.2 QA, then S8.3 video |
| Dec 20 | S8.3 post + submit | Buffer |

These are suggestions only; swap freely. The rule that matters is **Needs**.
