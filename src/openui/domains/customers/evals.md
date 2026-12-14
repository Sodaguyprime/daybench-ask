# Customers evals (S4)

Ask on `/ask-test` or Home. Expected screen, and what the gateway returned on 2026-12-14 (demo data, free model).

| # | Question | Expected | Got |
|---|---|---|---|
| 1 | Who hasn't booked in 2 months? | `CustomerList("lapsed", 60)`: Marcus Johnson, Elena Rossi | ✅ |
| 2 | Show me my best customers. | `CustomerList("spent", …, 5)` | ✅ after fix (model passes `0` for notSinceDays; now means no filter) |
| 3 | Tell me about the Hendersons. | `CustomerCard("c1")` | ✅ |
| 4 | Book Elena Rossi again for AC servicing on Thursday at 2pm with Ravi. | `RebookSheet("c4", "v3", "2026-12-17", 14, "s4")` | ✅ |
| 5 | Who are my recent customers? | `CustomerList("recent", …, 10)` | ✅ after rule tweak (limit 10) |
| 6 | Who hasn't booked in 6 weeks? | `CustomerList("lapsed", 42)` | not run |
| 7 | Rebook Amira Haddad. | `RebookSheet("c5")` only, no invented date | not run |
| 8 | What's Priya Sharma's phone number? | `CustomerCard("c2")` (contact buttons) | not run |
| 9 | Tell me about Bob Smith. | EmptyState (not in records), no card | not run |
