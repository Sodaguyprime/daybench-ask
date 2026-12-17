# Status board

**Each person changes only their own section's row, in that section's PR.** Claims (who's working on what) live on the GitHub issue's assignee, so this file never has to change mid-work.

Statuses: `Blocked` (needs aren't done) · `Ready` · `In progress` · `In review` · `Done`

| Section | Issue | Title | Needs | Status | Who | Branch | PR |
|---|---|---|---|---|---|---|---|
| S0.1 | [#1](https://github.com/Sodaguyprime/daybench-ask/issues/1) | Scaffold from Daybench demo code | none | Done | Ammar | s0-scaffold | [#20](https://github.com/Sodaguyprime/daybench-ask/pull/20) |
| S0.2 | [#2](https://github.com/Sodaguyprime/daybench-ask/issues/2) | Gateway spike | none | Done | Ammar | s0.2-gateway-spike | [#21](https://github.com/Sodaguyprime/daybench-ask/pull/21) |
| S0.3+0.4 | [#3](https://github.com/Sodaguyprime/daybench-ask/issues/3) | Pipeline and conventions | S0.1, S0.2 | Done | Ammar | s0.3-ask-pipeline | [#23](https://github.com/Sodaguyprime/daybench-ask/pull/23) |
| S1.1 | [#4](https://github.com/Sodaguyprime/daybench-ask/issues/4) | Ask home, answer view, history | S0 | In review | Mohanad | s1.1-ask-home | (this PR) |
| S1.2 | [#5](https://github.com/Sodaguyprime/daybench-ask/issues/5) | Voice input | S1.1 | In progress | Mohanad | s1.2-voice | |
| S1.3 | [#6](https://github.com/Sodaguyprime/daybench-ask/issues/6) | Edge states | S1.1 | In review | Mohanad | s1.3-s4-s6.1 | |
| S2 | [#7](https://github.com/Sodaguyprime/daybench-ask/issues/7) | Schedule & availability | S0 | Done | Ammar | s2-schedule | [#25](https://github.com/Sodaguyprime/daybench-ask/pull/25) |
| S3 | [#8](https://github.com/Sodaguyprime/daybench-ask/issues/8) | Money | S0 | Done | Ammar | s3-money | [#26](https://github.com/Sodaguyprime/daybench-ask/pull/26) |
| S4 | [#9](https://github.com/Sodaguyprime/daybench-ask/issues/9) | Customers | S0 | In review | Mohanad | s1.3-s4-s6.1 | |
| S5 | [#10](https://github.com/Sodaguyprime/daybench-ask/issues/10) | Staff documents | S0 | Done | Ammar | s5-documents | [#27](https://github.com/Sodaguyprime/daybench-ask/pull/27) |
| S6.1 | [#11](https://github.com/Sodaguyprime/daybench-ask/issues/11) | Rate limit, cap, kill switch | S0.3 | In review | Mohanad | s1.3-s4-s6.1 | |
| S6.2 | [#12](https://github.com/Sodaguyprime/daybench-ask/issues/12) | Cached chip answers | S1.1, S2–S5 | In review | Mohanad | s6.2-chip-cache | |
| S7.1 | [#13](https://github.com/Sodaguyprime/daybench-ask/issues/13) | References and BRAND.md | none | Done | Ammar | s7.1-brand | [#22](https://github.com/Sodaguyprime/daybench-ask/pull/22) |
| S7.2+7.3 | [#14](https://github.com/Sodaguyprime/daybench-ask/issues/14) | Tokens and shell rearrange | S7.1, S0.1, S1.1 | Done | Ammar | s7.2-tokens-shell | [#30](https://github.com/Sodaguyprime/daybench-ask/pull/30) |
| S7.4 | [#15](https://github.com/Sodaguyprime/daybench-ask/issues/15) | Motion | S7.3 | Done | Ammar | s7.2-tokens-shell | [#30](https://github.com/Sodaguyprime/daybench-ask/pull/30) |
| S7.5 | [#16](https://github.com/Sodaguyprime/daybench-ask/issues/16) | Design review | S7.4, S2–S5 | Done | Ammar | s7.2-tokens-shell | [#30](https://github.com/Sodaguyprime/daybench-ask/pull/30) |
| S10 | — | Online booking link + bookings per day | S2, S6.1 | Done | Ammar | s10-booking-link | (pushed to main, 0c21fea) |
| S11 | — | Landing page with a live demo | S6.2, S7.5, S8.1 | Ready (after #34 merges; S12 first) | Ammar | | |
| S12 | [#35](https://github.com/Sodaguyprime/daybench-ask/issues/35) | Customer ask box on the booking page | S10, S8 (#34) | In review (PR after #34 merges) | Ammar | s12-customer-ask | |
| S8.1 | [#17](https://github.com/Sodaguyprime/daybench-ask/issues/17) | Deploy | S6.1 | In review | Ammar | s8.1-deploy | [#33](https://github.com/Sodaguyprime/daybench-ask/pull/33) |
| S8.2 | [#18](https://github.com/Sodaguyprime/daybench-ask/issues/18) | QA and evals | everything else | Blocked | | | |
| S8.3 | [#19](https://github.com/Sodaguyprime/daybench-ask/issues/19) | README, video, post, submit | S8.2 | Blocked | | | |
