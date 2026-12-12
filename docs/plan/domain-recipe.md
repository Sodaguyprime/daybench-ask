# Domain recipe: adding to what the assistant can show

How to add a component, a query, an action and rules for one area (schedule, money, customers, documents). Everything for an area lives in `src/openui/domains/<area>/`. Outside it you touch only one line each in `library.ts`, `actions.ts` and `prompt.ts`.

**Worked example:** the money domain's `UnpaidList` and `markPaid` (S0.3). Copy its shape.

## The idea in one paragraph
The model never writes data. It picks a component and its *parameters*: `Stat("Owed", "owed", "2026-12-01", "2026-12-12")`. The component reads the live demo store and computes the figure. Buttons fire **actions** that change the store, and every component on screen recomputes, with no new model call (D23, D27).

## Files in a domain
```
src/openui/domains/<area>/
  components.tsx   "use client": defineComponent(...) for each component
  queries.ts       pure functions the components call (tested)
  actions.ts       defineHandler(...) for each action (tested)
  index.ts         exports { extension, rules } for the library and prompt
  __tests__/       queries.test.ts, actions.test.ts
```

## 1. A query (tested first)
A pure function over the store data: `(data, ...params) => value | null`. Return `null` for bad input (a malformed date, an unknown alias) so the component can say so instead of showing a wrong number. See `domains/core/queries.ts` (`statValue`).

Test seam 2: call it with `demoData("2026-12-12")` and check against the demo story (see `docs/plan/sections.md`), not against a copy of the same formula.

## 2. A component
```tsx
export const UnpaidList = defineComponent({
  name: "UnpaidList",
  description: "Completed jobs not fully paid yet, computed live, ...", // the model reads this: say what it shows and what each prop means
  props: z.object({}),            // positional order = key order: put the most important prop first
  component: function UnpaidListView({ props }) {
    const store = useStore();     // live data
    const fmt = useFmt();         // money, dates, language
    ...
  },
});
```
Rules:
- **Props are parameters, never data.** Dates are `YYYY-MM-DD`. People, services and customers are **aliases** from the context index (`s4`, `v3`, `c12`); turn them into ids with `resolveAlias(store, alias)` from `src/openui/context.ts`.
- Text the model writes (labels, headings) is fine. Figures are computed, always.
- Style with tokens only (`docs/spec/BRAND.md`).

## 3. An action (tested first)
```ts
// domains/money/actions.ts
export const moneyActions = {
  markPaid: defineHandler({
    schema: z.object({ bookingId: z.string() }),  // checked before anything touches the store
    run: ({ bookingId }, { store, today }) => {
      ...
      const paymentId = store.addPayment({ ... });
      return { ok: true, undo: (ctx) => ctx.store.removePayment(paymentId) };  // or { ok: false, error: "Nothing owed on this booking" }
    },
  }),
};
```
Fire it from a component with `useTriggerAction()`:
```tsx
trigger(`Mark ${name} paid`, undefined, { type: "markPaid", params: { bookingId: b.id } });
```
The first argument is the human-friendly message the page shows ("Done: Mark Julian Morris paid").

**Every action that changes data returns an `undo`** (D30). The toast shows **Undo** only when there is one. `undo` gets a fresh `ctx` when it runs, so use `ctx.store`, never the `store` from the outer call: that one is stale by then. If a store method doesn't tell you what it created, make it return the new id (as `addPayment` does).

Test seam 1: `dispatch("markPaid", payload, { store, today })` with a store double over `demoData`. Check the store call, and that a bad payload, unknown id or no-op changes nothing. Also call `result.undo(ctx)` and check the store is back where it started.

The `ask` action type is reserved: it asks a new question (`FollowUpChips` uses it).

## 4. Rules
Domain rules go in `index.ts` and join the system prompt. Keep each one a single sentence about *when to use which component*:
```ts
rules: ["For 'who owes me' or unpaid questions, show UnpaidList, with a Stat of metric owed above it when a period is named."],
```

## 5. Register (three lines outside your folder)
```ts
// src/openui/library.ts
import { schedule } from "./domains/schedule";
export const library = createLibrary(...).extend(money.extension).extend(schedule.extension);

// src/openui/actions.ts
import { scheduleActions } from "./domains/schedule/actions";
const REGISTRY = { ...moneyActions, ...scheduleActions };

// src/openui/prompt.ts
import { schedule } from "./domains/schedule";
additionalRules: [...core.rules, ...money.rules, ...schedule.rules],
```
`extension` adds your components to the `Stack.children` and `Grid.children` slots:
```ts
export const schedule = {
  extension: { components: { add: [{ component: StaffAvailability, slots: ["Stack.children", "Grid.children"] }] } } satisfies LibraryExtension,
  rules: [...],
};
```
Action names must be unique across domains.

## 6. Regenerate the prompt
```
npm run prompt
```
The `/api/ask` route can't import the library (react-lang needs client React), so the prompt is generated into `src/openui/system-prompt.generated.ts` (D28). `npm run dev` and `npm run build` do this for you; `npm test` fails if you forgot.

## 7. Check it live
`npm run dev`, open `/ask-test`, and ask a question your rules cover. Check that the answer picks your component, the figures match the normal pages, and the action changes the store. Each question costs one of about 100 free calls a day on your key: don't loop.

## Done checklist
- [ ] Query and action tests written first and passing (`npm test`), undo included
- [ ] Props are parameters and aliases, not data
- [ ] Three registration lines, prompt regenerated
- [ ] Tried live on `/ask-test`, at phone width too
- [ ] Log entry says which components, actions and rules you added
