# Staff documents evals

Ask each on Ask home and check the screen. "Last run" is the latest result against the gateway.

| # | Question | Expected screen | Last run (Dec 13) |
|---|---|---|---|
| 1 | Whose documents expire soon? | `DocumentExpiryList()`: Maya's visa expired, Ravi's visa (9 days) and Grace's health card (22 days) expiring. Renewed → date → saved, and Undo restores it | Pass |
| 2 | Is Ravi's visa still valid? | `DocumentExpiryList(["s4"], true)`: visa expiring soon, licence and passport valid | Pass |
| 3 | Show Ravi's full profile | `StaffCard("s4")` with documents and this week's jobs | Pass |
| 4 | Tell me about Maya | `StaffCard("s3")`, visa marked expired | Not run |
| 5 | Are all my staff's papers in order? | `DocumentExpiryList(null, true)` or problems only, never "all fine" in text | Not run |
| 6 | Remind Maya to renew her visa | `DocumentExpiryList(["s3"])`; Remind opens WhatsApp to Maya with the text filled in | Not run (opens wa.me) |
| 7 | When does Sara's driving licence expire? | `DocumentExpiryList(["s1"], true)` | Not run |
| 8 | Whose documents expire this year? | `DocumentExpiryList(null, true)`; the model must not compute dates in text | Not run |
