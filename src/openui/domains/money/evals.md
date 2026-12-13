# Money evals

Ask each on Ask home and check the screen. "Last run" is the latest result against the gateway.

| # | Question | Expected screen | Last run (Dec 13) |
|---|---|---|---|
| 1 | How did November go? | `ProfitSummary("2026-11-01", "2026-11-30")` + `IncomeChart("month", <a Nov date>)`; figures match the Money page | Pass |
| 2 | What did I spend on supplies in November? (follow-up chip) | `ExpenseBreakdown(<Nov 1>, <Nov 30>, "Supplies")` with the entries; Log expense works and undoes | Pass |
| 3 | Who still owes me money? | `UnpaidList()`: the demo's 2 unpaid jobs plus 1 part-paid; Other amount records a partial payment | Pass |
| 4 | How did I do this month? | `ProfitSummary(<1st>, <today>)` + `IncomeChart("month", <today>)`, "so far … at this point" wording | Not run |
| 5 | How's the year going? | `ProfitSummary(<Jan 1>, <today>)` + `IncomeChart("year", <today>)` | Not run |
| 6 | What did I spend this month? | `ExpenseBreakdown(<1st>, <today>)`, no category | Not run |
| 7 | Who owes me from last week? | `Stat` of metric owed for that week above `UnpaidList` | Not run |
| 8 | What did I spend on lunch? | No such category: `EmptyState` or ExpenseBreakdown saying it couldn't read the category | Not run |
| 9 | Remind Owen Carter to pay | `UnpaidList`; Send reminder opens WhatsApp with the text filled in, toast confirms | Not run (opens wa.me) |
