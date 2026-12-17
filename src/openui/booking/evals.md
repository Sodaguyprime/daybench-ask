# Customer ask box evals (S12)

Turn on the booking page in Settings, open `/book/<token>`, and ask each in the box above the picker. "Last run" is the latest result against the gateway. Dates below assume today is Thu Dec 17, 2026; work them out from the real today.

| # | Question | Expected screen | Last run (Dec 17) |
|---|---|---|---|
| 1 | AC servicing, I'm free next Thursday from 11 to 12 | `ConfirmSlot("v3", <next Thu>, 11)`; **Book 11:00 AM** fills the form below (AC servicing, that Thursday, 11:00) and scrolls to it | Pass (about 15 s) |
| 2 | Any morning this week? (chip) | `PickService("Any morning this week?")`; tapping a service asks "<service>: Any morning this week?" | Pass |
| 3 | AC servicing: Any morning this week? (from #2) | `OpenTimes("v3", <today or tomorrow>, <end of week>, 8, 12)`: only mornings, only days left this week | Pass (Fri Dec 18, 8–11 AM) |
| 4 | Weekends only, after 2pm (chip; or with a service named) | `OpenTimes` with weekdays and fromHour 14. If nothing matches it shows the closest times | Partial: in Arabic ("تنظيف عادي، عطلة نهاية الأسبوع فقط بعد الساعة 2 ظهراً") the model read the weekend as Fri–Sat (the GCC weekend) and showed Fridays 2–4 pm, which is right, so the nothing-matches fallback wasn't hit live. It is covered by the `matchTimes`/`closestTimes` tests |
| 5 | Deep cleaning this Saturday at 11 (the demo is closed at weekends) | `ConfirmSlot("v2", <Sat>, 11)` showing the closest open times instead | Pass: Fri 11, Fri 10, Mon 11, Mon 10 (after the closestTimes fix; before it, all four were Friday afternoon) |
| 6 | How much is a deep clean? | `NoMatch`: only helps find a time, call the business for anything else; Suggestions about times | Pass |
| 7 | And Friday? (after #5) | Keeps the service, changes the day: `OpenTimes` or `ConfirmSlot` for Friday | Pass: `OpenTimes` for Deep cleaning, Fri Dec 18 |
| 8 | (Arabic, light theme) Switch the app to Arabic, re-open the link, tap `أنا متفرغ الخميس القادم من 11 إلى 12` | `PickService` in Arabic; tapping صيانة المكيفات gives `ConfirmSlot` for next Thursday 11:00, right to left | Pass |
