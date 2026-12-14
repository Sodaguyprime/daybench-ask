# 03 · Architecture

## Stack

- **Next.js 16** (App Router), **React 19**, **TypeScript**, **Tailwind 4**, `lucide-react`, `recharts`. Match Daybench's versions.
- **OpenUI**: `@openuidev/react-lang` (library, `Renderer`), `@openuidev/lang-core` (`generateSystemPrompt`), and `@openuidev/react-ui` where its default components help. Use `@openuidev/cli` to scaffold the spec and create the API key.
- **Model**: OpenUI Gateway (`https://api.thesys.dev/v1`), called through the OpenAI SDK with `stream: true`. The model ID will be chosen in Section 0.2.
- **Rate limit and cap**: Upstash Redis (free tier, added through the Vercel Marketplace). It's confirmed in Section 6.1.
- **Tests**: Vitest. **Lint**: ESLint. **Package manager**: npm.
- **Hosting**: Vercel.

## How a question becomes a screen

```
 Ask bar / chip / mic
        │ question + UI language + compact context index
        ▼
 POST /api/ask  (server)
   ├─ chip? ──► stream the cached OpenUI Lang from src/openui/cache/  (free)
   ├─ rate-limit + daily-cap check (Upstash)
   ├─ system prompt = generateSystemPrompt({ library }) + our domain rules
   └─ OpenUI Gateway (stream) ──► pipe the text back
        ▼
 <Renderer response={text} library={library} isStreaming onAction={dispatch}>
   components read LIVE data from the demo store (useStore)
        ▼
 onAction ─► action registry ─► store mutation ─► components re-render
```

### Key design choice: "query components" (to be confirmed in Section 0.3)

The model **doesn't write data into the UI**. It picks components and their *parameters*, and each component reads live data from the browser's demo store. For example:

```
root = Stack([h, grid, next])
h = Heading("Free on Thursday afternoon")
grid = StaffAvailability("2026-12-17", "12:00", "18:00", "ac-service")
next = FollowUpChips(["Book the Hendersons there", "Who's free Friday?"])
```

Why this works:
- **No made-up numbers.** Totals, names and dates always come from the store.
- **Actions update in place.** After **Assign**, the grid re-renders from the store, with no new model call.
- **Fewer tokens**, so it's faster and cheaper with the free credits.
- **Cached chip answers stay correct** even after the visitor changes data, because the components compute live.
- The page sends a **compact context index** with each question so the model can resolve names to IDs: today's date, staff (id, name, skills), services (id, name), customer names and IDs (about 40, a few hundred tokens), and the UI language.

The fallback, if the spike shows the model needs to see real values to answer (for example "how did November go, in one sentence"), is a small set of **server-side data tools** the model can call before it writes UI. That needs the store data posted with the request. Decide this in Section 0.3 and write it in `01-decisions.md`.

## Actions

- Components fire actions through OpenUI's action mechanism. The exact syntax isn't confirmed yet: the docs show `@ToAssistant("...")` and the `Renderer`'s `onAction` prop. Section 0.3 finds the real shape.
- `src/openui/actions.ts` is a **registry**: `{ [name]: (payload, store) => result }`. Each domain registers its own actions in its own file.
- Two kinds of action:
  - **Mutations** (`assignJob`, `markPaid`, …) change the store, show a toast with **Undo**, and keep the screen.
  - **Follow-ups** (`ask`) send a new question and push a new screen.
- Payloads are checked with Zod before they touch the store.

## Folder layout

```
src/
  app/
    (app)/page.tsx            Ask home
    (app)/…                   normal pages (calendar, bookings, customers, money, team)
    api/ask/route.ts          the only server route: cache → limits → gateway
  components/
    ask/                      AskBar, SuggestionChips, VoiceButton, AnswerView, HistoryNav
    …                         copied Daybench components (restyled in Section 7)
  openui/
    library.ts                createLibrary(): imports every domain's components
    actions.ts                action registry + dispatch
    context.ts                builds the compact context index
    prompt.ts                 system prompt = generated + rules from each domain
    cache/                    recorded chip answers (recordings.json), lookup, replay, date placeholders
    domains/
      core/                   Stack, Heading, Stat, Callout, EmptyState, FollowUpChips…
      schedule/               components.tsx, actions.ts, rules.md, *.test.ts
      money/
      customers/
      documents/
  lib/                        copied Daybench demo code (store, demo data, types, money, format, i18n…)
  server/
    limits.ts                 rate limit + daily cap
    gateway.ts                gateway client
```

**One folder per domain** is what lets two people work at the same time. A domain section touches only its own folder, plus one import line in `library.ts`, `actions.ts` and `prompt.ts`.

## What we reuse from Daybench (`../Customer Dashboard/cleaning-dashboard`)

Allowed (demo-mode only):
- `src/lib/`: `types.ts`, `demo.ts` (rewritten for a generic USD business), `store.tsx` (demo path only), `money.ts`, `format.ts`, `use-fmt.ts`, `i18n.ts`, `scheduling.ts`, `documents.ts`, `contact.ts`, `color.ts`, plus their tests in `__tests__/`
- `src/components/`: `ui.tsx`, `app-shell.tsx`, `booking-row.tsx`, `booking-forms.tsx`, `schedule-glance.tsx`, `income-chart.tsx`, `money.tsx`, `expiry-alert.tsx`, `contact-links.tsx`
- The pages under `src/app/(app)/` (calendar, bookings, customers, money, team), with the demo store only

**Never copy:** `src/lib/supabase/`, `auth.ts`, `proxy.ts`, the `login`/`reset-password` pages, `account-card.tsx`, `password-input.tsx`, `getting-started.tsx`, `scripts/package.mjs`, `features/gumroad/`, `LICENSE`, `.env*`, or anything else that talks to Supabase.

The store should become **demo-only**: remove the Supabase branch entirely rather than leaving it switched off.

## Credit safety (Section 6)

- **Cached chips**: in Section 6.2 we record each chip's real gateway answer, in English and Arabic, into `src/openui/cache/recordings.json` (`npm run record-chips`). `/api/ask` replays it before the limits, with realistic chunk timing (about 30 ms per chunk) so it still looks like streaming. Only a chip asked fresh is replayed; mid-conversation it goes live. Dates are stored as placeholders and filled with the visitor's today (D36). Re-record whenever components change: the recordings test fails until you do.
- **Per-visitor rate limit**: about 15 live questions per visitor per day, keyed by a hash of the IP and a cookie id. Chips don't count.
- **Daily cap**: a global count of live requests (and tokens, if the gateway reports them) per UTC day. Past the cap, only chips work. Both limits are environment variables.
- **Kill switch**: `ASK_LIVE=0` makes the whole app cache-only.

## Environment variables (`.env.example`)

```
THESYS_API_KEY=           # OpenUI Gateway, server only
OPENUI_MODEL=             # set in Section 0.2
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
ASK_LIVE=1
ASK_PER_VISITOR_PER_DAY=15
ASK_DAILY_CAP=500
```

## Testing (the seams; agree on them before writing tests)

Agreed with Ammar on 2026-12-12 (Q4). Seams 1, 2, 3 and 6 are tested from S0.3; 4 and 5 arrive with S6:
1. **Action handlers**: `dispatch(name, payload, store)` gives the expected store change, or rejects a bad payload.
2. **Query functions** each component uses (for example `availability(store, date, from, to, service)`): pure functions, tested directly.
3. **Context index builder**: its shape and size budget.
4. **Limits**: allow, block and reset on a fake clock and a fake Redis.
5. **Cache replay**: the replayed stream equals the recorded text.
6. **Answer unwrapping**: `extractOpenUI(text)` strips the gateway's cloud wrapper and code fence, including mid-stream.

Visual components get checked in the browser preview, not with unit tests.

## Library notes

- `@openuidev/channels` (later, for WhatsApp) needs `recharts@2`, but we use `recharts@3`. Deal with that when WhatsApp starts, for example by rasterizing charts separately.
