# Customer ask box evals (S12)

Turn on the booking page in Settings, open `/book/<token>`, and ask each in the box above the picker. "Last run" is the latest result against the gateway. Dates below assume today is Thu Dec 17, 2026; work them out from the real today.

| # | Question | Expected screen | Last run (Dec 17) |
|---|---|---|---|
| 1 | AC servicing, I'm free next Thursday from 11 to 12 | `ConfirmSlot("v3", <next Thu>, 11)`; **Book 11:00 AM** fills the form below (AC servicing, that Thursday, 11:00) and scrolls to it | Pass (about 15 s) |
| 2 | Any morning this week? (chip) | `PickService("Any morning this week?")`; tapping a service asks "<service>: Any morning this week?" | Pass |
| 3 | AC servicing: Any morning this week? (from #2) | `OpenTimes("v3", <today or tomorrow>, <end of week>, 8, 12)`: only mornings, only days left this week | Pass (Fri Dec 18, 8–11 AM) |
| 4 | Weekends only, after 2pm (chip) | No service named → `PickService`; once picked, `OpenTimes` with weekdays [0, 6] and fromHour 14, which finds nothing (the demo is closed at weekends) and shows the closest times | Not run |
| 5 | Deep cleaning on Thursday at 11 when that time is taken (book it first) | `ConfirmSlot` showing the closest open times instead | Not run |
| 6 | How much is a deep clean? | `NoMatch`: only helps find a time, call the business for anything else; Suggestions about times | Not run |
| 7 | And Friday? (after #1) | Keeps AC servicing, changes the day: `OpenTimes` or `ConfirmSlot` for next Friday | Not run |
| 8 | (Arabic) Switch the app to Arabic, re-open the link, ask `أنا متفرغ الخميس القادم من 11 إلى 12` | Same as #1 (via PickService), in Arabic, right to left | Not run |
