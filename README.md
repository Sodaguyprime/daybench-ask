# Daybench Ask

> Ask your business a question. Get the screen you need, not a paragraph.

Daybench Ask helps a small service business (cleaning, AC servicing, pest control, handyman) run its day. Instead of menus and dashboards, the owner asks a question and gets a working screen back. Ask *"Who's free Thursday afternoon?"* and you get a staff grid with buttons that really book the job.

Built with [OpenUI](https://www.openui.com) for the **Burn The Chat** buildathon (Application track), Dec 2026.

**Live demo:** https://daybench-ask.vercel.app (no sign-up needed). It opens on the landing page; **Open the app** (or [/app](https://daybench-ask.vercel.app/app)) goes straight into the demo.

![Home: ask a question or tap a suggestion](docs/screenshots/home.png)

## Try it in one minute

1. Open the live demo and tap **Open the app**. It runs on a sample business, Brightside Home Services, booked through the end of next month.
2. Tap a suggested question, for example **Who still owes me money?** The answer streams in as a screen.
3. Use the screen: tap **Mark paid**, **Assign** or **Remind**. The change is real: the other pages (Calendar, Bookings, Money) show it.
4. Type your own question, like *"How did last month go?"* or *"Tell me about Ravi Patel"*.
5. Customer side: go to **Settings → Online booking**, turn it on, and open the link. Customers can type *"I'm free next Thursday 11 to 12"* and get the matching open times to book.

Everything you change stays in your browser. **Reset demo** in the sidebar brings the sample data back.

## What it does

| Area | Ask things like | You get |
|---|---|---|
| Schedule | What's on tomorrow? Who's free Thursday afternoon? | The day's jobs, a staff grid, buttons to assign |
| Money | How did I do this month? Who still owes me money? | Profit, a chart, unpaid jobs with **Mark paid** |
| Customers | Who hasn't booked in a while? | Customer cards with rebook and notes |
| Staff documents | Whose documents expire soon? | Expiring visas and cards with **Renewed** and **Remind** |

Also: English and Arabic (right to left), light and dark mode, and a phone-first layout.

| *"Who's free Thursday afternoon?"* | *"Who still owes me money?"* |
|---|---|
| ![A staff grid with Assign buttons](docs/screenshots/answer-schedule.png) | ![Unpaid jobs with Mark paid buttons](docs/screenshots/answer-money.png) |

## How it works

The AI never writes free text answers. It picks components from our OpenUI library (a staff grid, a profit chart, an unpaid list…) and passes them parameters. The components read the live business data themselves, so the numbers are always real, and every button changes real data. The regular pages (Calendar, Bookings, Customers, Team, Money) are there too, and they update along with it.

![The calendar](docs/screenshots/calendar.png)

The six suggested questions replay saved answers, so they're instant and free. Typed questions go to the model live, with a per-visitor and a daily limit.

## Run it locally

Needs Node 22+.

```
npm install
cp .env.example .env.local   # then fill in THESYS_API_KEY
npm run dev                  # http://localhost:3000
```

Without a key, the suggested questions still work; typed questions need the key. Every setting is explained in [.env.example](.env.example).

```
npm test           # tests
npm run lint
npm run typecheck
```

## For contributors

Read [AGENTS.md](AGENTS.md) first. The spec is in [docs/spec/](docs/spec/), the plan in [docs/plan/sections.md](docs/plan/sections.md), and progress in [docs/tracking/STATUS.md](docs/tracking/STATUS.md).

## Made by

- Mohanad Moawia ([@Mohanad2439](https://github.com/Mohanad2439))
- Ammar Ahmed ([@Sodaguyprime](https://github.com/Sodaguyprime))
