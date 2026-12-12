# Gateway findings (S0.2 spike)

Status: **draft**. The docs and offline checks are done. The live runs (§5) are waiting on `THESYS_API_KEY`.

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

**Unknown until the live run:** whether token costs on the Free plan need a card on file, whether the stream reports `usage`, real time to first token, and which model writes the best screens.

### Live run results
_TBD: fill in from `.scratch/spike/out/results.json`._

| Model | Mode | Question | First token | Total | Valid? | Notes |
|---|---|---|---|---|---|---|

## 6. Recommendation (provisional)

- **Mode:** cloud (gateway repair) with **query components and custom actions**. Don't use OpenUI's Query/Mutation.
- **Model:** provisionally `anthropic/claude-haiku-5.5`, the cheapest Claude at $0.10/$0.50 per 1M tokens. Confirm its screen quality against one stronger model in §5.
- **Budget sketch:** a screen is roughly 2–3k prompt tokens plus about 300 output tokens, so well under $0.01 per question on Haiku. The real limit is **3,000 API calls a month** on Free, which is why cached chips and the daily cap matter (S6).
- Skip `@openuidev/react-ui` unless S1.1 finds a component worth taking.
