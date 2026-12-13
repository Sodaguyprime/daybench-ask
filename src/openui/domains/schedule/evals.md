# Schedule evals

Ask each on `/ask-test` (later Ask home) and check the screen. "Last run" is the latest result against the gateway.

| # | Question | Expected screen | Last run (Dec 13) |
|---|---|---|---|
| 1 | Who's free next Thursday afternoon for an AC job? | `StaffAvailability(<next Thu>, 12, 18, ["s4"], "v3")`: Ravi free 12–6 (demo story). Assign → customer picker → booked | Pass |
| 2 | Move Ravi's 1pm on Thursday to Friday at 10 | `JobCard(<Thu>, "s4", 13, null, <Fri>, 10)` with a "Move to Fri 10:00 am" button; pressing it moves the job and the card follows | Pass (after the null-prop fix) |
| 3 | What does this week look like? | `WeekStrip(<today>)`; tapping a day asks "What's on …?" | Pass |
| 4 | What's on Tuesday, December 15? (from a WeekStrip tap) | `DayTimeline(<Tue>)`, everyone | Pass |
| 5 | What's on tomorrow for Maya? | `DayTimeline(<tomorrow>, ["s3"])` | Pass |
| 6 | Is anyone free on Monday the 21st for a deep clean? | `StaffAvailability(<date>, 8, 18, cleaners, "v2")`. Should include Sara (s1, team lead on the cleaning crew) | Partial: left out Sara, whose role reads "Team lead" |
| 7 | Cancel Sofia Garcia's AC job on Tuesday | `JobCard(<Tue>, "s4", null, "c9")` with Cancel job; never claims it's cancelled | Pass (after the "never guess an hour" rule) |
| 8 | Is anyone free on <the demo's day off>? | `StaffAvailability` saying the business is closed that day | Not run |
| 9 | Mark this morning's jobs done | `DayTimeline(<today>)` or a JobCard per job; Mark done only on jobs dated today or earlier | Not run |
| 10 | Who's free Saturday? | StaffAvailability saying it isn't a working day | Not run |
