# Gateway findings (S0.2 spike)

Status: **done** (2026-12-12). Docs, offline checks and live runs. The raw outputs are in `.scratch/spike/out/` (not committed).

Sources: openui.com/docs (getting-started, defining-components, actions, reactive-state, system-prompts, gateway, gateway/models, gateway/pricing-credits, api-reference/cli), the package type definitions in `@openuidev/lang-core@1.3.0`, and the spike in `.scratch/spike/`.

## 1. Packages

| Package | Version | Notes |
|---|---|---|
| `@openuidev/react-lang` | 1.3.0 | `Renderer`, `defineComponent`, `createLibrary`, hooks. Needs React 19 and zod `^3.25 \|\| ^4`. |
| `@openuidev/lang-core` | 1.3.0 | Parser, `generateSystemPrompt`, no React. Use it on the server. |
| `@openuidev/react-ui` | 0.20.3 | Prebuilt chat UI and default libraries. **We probably don't need it.** It pulls in zustand and react-headless. |
| `@openuidev/cli` | 0.6.4 | `generate-api-key`, `generate --spec`. |

Import zod as `import { z } from "zod/v4"`, as the docs recommend.

## 2. Defining our library (confirmed)

```ts
const StaffAvailability = defineComponent({
  name: "StaffAvailability",
  description: "Grid of staff x free slots for one day…",   // goes into the prompt
  props: z.object({ date: z.string(), fromHour: z.number(), toHour: z.number(), serviceId: z.string().optional() }),
  component: ({ props, renderNode }) => <Grid … />,
});
const library = createLibrary({ root: "Stack", components: [...], actions: [assignJob, ...] });
```
- Props are **positional in OpenUI Lang, in zod key order**. Optional props come last.
- Child slots: `z.array(z.union([A.ref, B.ref]))`, rendered with `renderNode(props.children)`.
- `library.toSpec()` feeds `generateSystemPrompt`. `library.toJSONSchema()` feeds `createParser` (validation and tests).

## 3. Actions (confirmed; this answers Q3)

- Built-in: `@ToAssistant(msg, context?)`, `@OpenUrl(url)`, `@Set($v, x)`, `@Reset($v…)`, `@Run(queryOrMutation)`, `Action([...])` for several steps.
- **Custom actions** are declared with `defineAction({ name, description, params: z.object(...) })` and passed in `createLibrary({ actions })`. The model writes `@assignJob("s4", 13)`.
- Checked offline: it parses to `mappedProps: { staffId: "s4", startHour: 13 }`.
- The app receives them in `<Renderer onAction>` as:
  ```ts
  interface ActionEvent { type: string; params: Record<string, unknown>; humanFriendlyMessage: string; formState?: Record<string, unknown>; formName?: string }
  ```
  `LibraryActionEvent<typeof library>` narrows `params` by `type`.
- **Components can fire actions from React code** with `useTriggerAction()`. So our `StaffAvailability` grid can call `assignJob` itself when a slot is tapped, and the model doesn't need to write a button per slot.

## 4. Data: query components vs OpenUI's own Query/Mutation (input to Q2)

OpenUI has built-in data tools: `Query("tool", {args}, default)`, `Mutation(...)`, `@Run`, `$variables`, and a client `toolProvider={{ name: async (args) => … }}` on `<Renderer>`.

**The catch:** in **gateway cloud mode** (`generateSystemPrompt({ cloud: true })`, the mode where the gateway repairs broken OpenUI Lang), the wire options are cut down to `preamble`, `examples` and `additionalRules`. **`tools`, `toolCalls`, `bindings` and `editMode` are dropped.** So Query/Mutation in the language and gateway repair **don't go together**.

That makes our planned **query components** the right fit for the gateway:
- Components take parameters, such as `StaffAvailability("2026-12-17", 12, 18, "v3")`, and read live data from the store inside React.
- Actions are custom `defineAction`s, which cloud mode *does* keep (checked: the cloud config block contains `assignJob`'s signature).
- We keep gateway repair, and the model never handles real numbers.

The fallback is local mode: we build the full prompt ourselves with tools enabled, and the gateway is just a model proxy with no repair. §5 measures whether that's needed.

## 5. Gateway (partly confirmed; live numbers TBD)

| | |
|---|---|
| Base URL | `https://api.thesys.dev/v1` (OpenAI-compatible `chat/completions`; a Responses API too) |
| Key | `THESYS_API_KEY`, created with `npx @openuidev/cli@latest generate-api-key -f .env.local` (the default file is `.env`) |
| Models | `{author}/{slug}`. **Claude is available**, for example `anthropic/claude-haiku-5.5` ($0.10 in / $0.50 out per 1M tokens), plus Sonnet and Opus IDs. Also OpenAI and Google. "Hundreds" of models in total. |
| Price | Provider list price per token, **no markup**, plus **one "API call" per response** from the plan |
| Free plan | $0/month, **3,000 API calls/month**. Some `:free` models (such as `google/gemini-3.6-flash-free`) cost no tokens, but they're limited to about 100 calls a day and **may train on the data**. |
| Paid | Build $49/month for 25k calls; Grow $499/month |
| Rate limits | Not published as numbers ("core limits" on Free). HTTP 429 when blocked by billing. Check https://console.thesys.dev/limits. |
| Repair | Server-side, during the stream, **only in cloud mode**. Autofix is a separate paid API ($0.02 per run). |
| Hackathon credits | $100 of OpenUI Cloud credits **after** the build is accepted, so they can't fund development |

### What the live run showed (important)

- **Our key on the Free plan can't call any paid model.** Claude Haiku 5.5, Claude Sonnet 5.5, GPT-6.1 Terra, Gemini 3.8 Flash and Meta's `:free` model all return *"needs credits or your own provider key (BYOK). Add credits at console.thesys.dev/credits or BYOK at console.thesys.dev/byok."* The 3,000 free API calls cover the gateway's own fee, **not tokens**.
- **`google/gemini-3.6-flash-free` works with no credits.** It's limited to about 100 calls a day, and the provider may use request data for training. That's fine for sample data and development.
- `GET /v1/models` lists only the older **C1** catalogue (34 `c1/...` IDs). Those **can't be used in cloud mode** ("Model with version cannot be used with managed-openui config. Use a bare model name").
- **The stream reports `usage`** with `stream_options: { include_usage: true }`.
- **Cloud mode wraps the answer** in `]]>openui:content?thesys=true` … a fenced `openui-lang` block … `]]>openui:end`. Strip it with `parseMessage` from lang-core before rendering (or check whether `Renderer` handles it). Local mode returns bare OpenUI Lang.

### Live run results (gemini-3.6-flash-free; 2 questions × 2 modes)

| Mode | Question | First token | Total | Prompt / output tokens | Valid? |
|---|---|---|---|---|---|
| cloud | "Who's free Thursday afternoon for an AC job?" | 1.65 s | 2.06 s | 2046 / 91 | yes, 0 errors |
| cloud | "How did November go, and who still owes me money?" | 1.07 s | 1.71 s | 2047 / 190 | yes, 0 errors |
| local | Thursday | 0.96 s | 1.36 s | 1040 / 85 | yes, 0 errors |
| local | November | 1.02 s | 1.62 s | 1041 / 165 | yes, 0 errors |

What it wrote for Thursday, in cloud mode:
```
root = Stack([title, avail, questions])
title = Heading("Staff Availability: Thursday Afternoon (AC Servicing)")
avail = StaffAvailability("2026-12-17", 12, 17, "v3")
questions = FollowUpChips(["Who is available on Friday instead?", "Show unpaid jobs", "What are our total expenses this month?"])
```
**The query-component design works**: it resolved "Thursday" to the right date, "afternoon" to 12–17 and "AC job" to service `v3`, and it wrote no numbers itself. November used `Stat("income", "2026-11-01", "2026-11-30")` and similar, plus `UnpaidList()`.

## 6. Recommendation

- **Mode:** cloud (gateway repair) with **query components and custom actions**. Don't use OpenUI's Query/Mutation. *(Answers Q2; S0.3 confirms it in the real app.)*
- **Model for development:** `google/gemini-3.6-flash-free`. It's free, fast (about 2 s per screen) and correct on our first two questions. Set `OPENUI_MODEL` from the environment so switching is one line.
- **Model for launch: Ammar decides** (Q8):
  - (a) Stay on the free model. That's about 100 calls a day, so a public link depends on cached chips plus a low daily cap.
  - (b) Add a small amount of gateway credit and switch to `anthropic/claude-haiku-5.5`. At about 2k in / 200 out per screen that's roughly $0.0003 per question, so $5 covers more than 10,000 questions.
  - (c) BYOK with our own Anthropic key.
- **Budget:** about 2k prompt tokens in cloud mode and about 1k in local mode, plus 100–200 output tokens per screen. Calls per day, not tokens, are the limit on Free.
- Skip `@openuidev/react-ui` unless S1.1 finds a component worth taking.
