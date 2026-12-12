# 02 · Product

## The core loop

1. The owner opens the app. **Home is the ask bar** with suggestion chips and a mic button, plus a small "today at a glance" strip underneath (reusing Daybench's schedule glance).
2. They ask by typing, tapping a chip or speaking.
3. The screen **streams in** as real components while the model writes.
4. They act on it: assign, mark paid, remind, rebook. The data changes, and the screen shows it at once.
5. They can ask a follow-up, go **Back** to the previous screen, or open a normal page from the sidebar.

## Screens and navigation

- **Ask home** (`/`): ask bar, chips, mic, a "today" strip.
- **Answer view**: one generated screen at a time. The question appears as a title chip at the top. **Back** and **Forward** move through the last ~10 answers, kept for the session in memory and replayed from the stored OpenUI Lang, so no new model call is needed.
- **Normal pages** stay in the sidebar: Calendar, Bookings, Customers, Money, Team. They're the fallback, and they prove changes are real.
- **Follow-up buttons** inside a generated screen (such as "See November's unpaid jobs") ask a new question and push a new screen onto the stack.

## The four areas

Each area is a set of **OpenUI components** the model can use, plus **actions** those components can trigger. The model picks and arranges components; it never invents data. All numbers come from the demo store through **data tools** that we run on the server, or in the browser as decided in Section 0.3.

### 1. Schedule & availability
Example questions:
- "Who's free Thursday afternoon for an AC job?"
- "What's on tomorrow?"
- "Move Sara's 3pm to Friday."

Components:
- `DayTimeline`: one day's jobs, by staff member
- `StaffAvailability`: staff × time slots for a day or range, with an **Assign** button on free slots
- `JobCard`: one booking (customer, service, time, staff, price, paid state) with **Reschedule**, **Cancel** and **Mark done**
- `WeekStrip`: a week with a job count per day; tapping a day opens it as a follow-up

Actions: `assignJob`, `rescheduleJob`, `cancelJob`, `completeJob`.

### 2. Money
Example questions:
- "How did November go?"
- "Who still owes me money?"
- "What did I spend on supplies this month?"

Components:
- `ProfitSummary`: income, expenses and profit for a period, compared with the target
- `IncomeChart`: running total for a week, month or year (reuses Daybench's chart)
- `ExpenseBreakdown`: by category
- `UnpaidList`: unpaid and partly paid jobs, with **Mark paid** and **Send reminder**

Actions: `markPaid` (full or partial; cash, transfer or card), `logExpense`, `sendPaymentReminder`. The reminder is simulated: it shows a toast and opens a WhatsApp deep link with the text filled in.

### 3. Customers
Example questions:
- "Who hasn't booked in 2 months?"
- "Show me my best customers."
- "Tell me about the Hendersons."

Components:
- `CustomerList`: customers with last visit, total spent and booking count
- `CustomerCard`: details, history and contact buttons (Call, WhatsApp), with **Rebook**
- `RebookSheet`: choose a service, date, time and staff, then confirm

Actions: `rebookCustomer` (creates a booking), `addCustomerNote`.

### 4. Staff documents
Example questions:
- "Whose documents expire soon?"
- "Is Ravi's visa still valid?"

Components:
- `DocumentExpiryList`: grouped by expired, expiring and valid (reuses Daybench's expiry-alert logic)
- `StaffCard`: a person's documents and this week's jobs

Actions: `markDocumentRenewed` (asks for the new expiry date), `sendDocumentReminder` (simulated).

### Shared building blocks
`Stack`, `Grid`, `Heading`, `Text`, `Stat` (one number with a label and delta), `Badge`, `Callout`, `EmptyState`, `FollowUpChips` (two or three suggested next questions at the bottom of every answer). Where they fit, reuse `@openuidev/react-ui`'s defaults, restyled with our tokens.

## Input

- **Ask bar**: one line. Enter submits; Esc clears.
- **Suggestion chips**: about 6 hand-picked questions across the four areas. These are served from **cached streams** (see `03-architecture.md`), so they're instant and cost nothing.
- **Voice**: a mic button using the browser's Web Speech API, with live transcription into the bar, sent on pause. Hide the button where the browser doesn't support it (Firefox). English only for now.

## States the UI must handle

- **Streaming**: skeletons for components that haven't arrived yet. The first component should show in under about 1.5 seconds.
- **Off-topic question** (such as "write me a poem"): a friendly `Callout` that says what it can help with, plus chips.
- **Nothing found** (such as "jobs on Christmas"): an `EmptyState` with a sensible follow-up.
- **Gateway error or timeout**: a calm error card with Retry and a list of chips that still work from the cache.
- **Rate limit or daily cap reached**: explain kindly; chips still work.
- **Ambiguous question** ("move Sara's job" when she has two): the model shows the candidates as `JobCard`s to pick from; it never guesses.
- **Destructive actions** (cancel a job): confirm inline first.

## Language and direction

- English UI for the demo. Keep Daybench's i18n (`t()` keys) for every fixed string in components.
- Every component must lay out correctly in RTL (logical CSS properties only: `ms-`/`me-`, `start`/`end`).
- The model's own text follows the UI language, which is passed in the system prompt.

## Demo data

- A generic home-services company in **USD**, with about 5 staff, about 40 customers, six months of history and upcoming jobs. Dates are relative to today, as in Daybench, so the demo never looks stale.
- Seed it with good story moments: one customer who hasn't booked in 70 days, two unpaid jobs, one expired visa, one expiring in 9 days, and a free afternoon on Thursday.
- Changes are saved per visitor in their browser; **Reset demo** restores the sample data.

## Later (not before Dec 20)

- **WhatsApp channel** via `@openuidev/channels` and Meta's Cloud API. A customer books on WhatsApp and the dashboard updates live; the owner asks questions in WhatsApp. Reuses the same data tools and actions.
- **Arabic demo**: switch on Arabic, test RTL in generated screens, and take Arabic voice input.
- **Pin a generated screen to Home** as a widget.
