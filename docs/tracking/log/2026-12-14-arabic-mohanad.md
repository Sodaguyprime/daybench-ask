# 2026-12-14 · Arabic throughout (generated screens and sample data) · Mohanad

## Done
- `src/lib/demo-i18n.ts`: `DEMO_AR` (every English string in the sample business → Arabic; people keep their names in Arabic script) and `localizeDemo(data, lang)`. Only values still equal to the sample's text in the other language are swapped, so owner edits stay and switching back restores English exactly. The Handyman service and the Handyman role get different Arabic.
- `store.tsx` `updateSettings`: a language change localizes customers, services, staff, expenses and the business name. `demo.ts` `loadDemo`: a copy saved in Arabic is localized on load.
- Generated screens (`schedule`, `money`, `documents`, `core` components): every label, empty state, aria-label and toast message now comes from new `gen.*` strings (en + ar block in `i18n.ts`). Expense categories and payment methods use the existing `cat.*`/`method.*` strings.
- WhatsApp texts: `reminderText(lang, …)`, `docReminderText(lang, …)`.
- Action errors: new `fail(store, key)` in `src/openui/define.ts`; every handler and `dispatch` explain refusals in the app language (`err.*`).
- Public booking page (`booking-link-page.tsx`): every string, date and time in the owner's language (new `bpg.*` strings), right to left in Arabic. `buildSnapshot` publishes `settings.lang`; the server keeps it (default `en`) and returns it from `view`; refusals and the 503 carry a `code` (`inactive`, `details`, `tooMany`, `taken`, `paused`, `unavailable`). English when the page can't load or the link predates this.
- `scripts/record-chips.ts` builds Arabic contexts from the Arabic sample, as a visitor sends them.
- Tests: `demo-i18n.test.ts` (6), `loadDemo` in Arabic (1), Arabic reminders (2), Arabic action error (1), booking page language and refusal codes (3). Suite 242/242, `tsc`, `eslint` clean.

## Decisions
- D37 (see `01-decisions.md`).

## Not done / next
- Not checked by clicking in a browser: switch to Arabic in Settings and open Ask home → "ما المواعيد غداً؟", the Calendar, Customers, Team and Money pages.
- A link already shared shows English until the owner's dashboard syncs it again.

## Heads-up for the other person
- Touched files outside my sections: `src/openui/domains/{schedule,money,documents,core}/components.tsx`, their `actions.ts` and `queries.ts` (`reminderText`/`docReminderText` take `lang` first), `src/openui/define.ts`, `src/openui/actions.ts`, `src/lib/store.tsx`, `src/lib/demo.ts`, and S10's `booking-link-page.tsx`, `src/lib/booking-link.ts`, `src/server/booking-link.ts`, `src/app/api/book/[token]/route.ts`.
- New component text goes through `fmt.t(...)` with an en + ar entry; new action errors through `fail(store, "err.…")`.
- Adding to the sample business in `demo.ts` means adding its Arabic to `DEMO_AR` (the test checks every sample string has one).

## Time
- About 2 h.
