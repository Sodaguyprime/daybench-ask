# Daybench Ask

> Ask your business a question. Get the screen you need, not a paragraph.

Daybench Ask is a demo of Daybench, an app for running small service businesses (bookings, staff, customers, money), rebuilt around one idea: **the answer is the interface**. You ask *"Who's free Thursday afternoon?"* and get a live staff grid with **Assign** buttons that really book the job.

Built with [OpenUI](https://www.openui.com) for the **Burn The Chat** buildathon (Application track), Dec 2026.

**Status:** planning. See [docs/tracking/STATUS.md](docs/tracking/STATUS.md).

## Run it

Needs Node 22+.

```
npm install
npm run dev        # http://localhost:3000
npm test           # vitest
npm run lint
npm run typecheck  # run `npx next typegen` once first, if it complains about LayoutProps
```

The app runs entirely in the browser on a sample business (Brightside Home Services). Changes are saved in your browser, and **Reset demo** in the sidebar brings the sample back.

## For contributors (humans and AI agents)

1. Read [AGENTS.md](AGENTS.md). It holds the working rules.
2. The spec is in [docs/spec/](docs/spec/), and the build plan is in [docs/plan/sections.md](docs/plan/sections.md).
3. Claim a section, then follow [docs/workflow.md](docs/workflow.md).
