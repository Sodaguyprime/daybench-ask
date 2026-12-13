# Rules for everyone working here (people and AI agents)

Two people are building this in parallel, each with their own AI agent. These rules exist so nobody overwrites anybody, and so the next person always knows what happened.

## Before you start a session

1. Read `docs/tracking/STATUS.md`. Pick a section that's **Ready**, meaning all of its dependencies are **Done**.
2. Read that section in `docs/plan/sections.md` and any spec files it links to.
3. Read the latest entries in `docs/tracking/log/`, at least the ones for sections yours depends on.
4. Doing UI work? Read `docs/spec/BRAND.md` first. Use only its tokens.
5. Claim the section: assign yourself to its GitHub issue. The issue is the lock, so nobody else starts it.
6. Branch from up-to-date `main`: `git switch main && git pull && git switch -c s<N>-<short-name>` (for example `s3-money`).

## While you work

- **Stay inside your section's files.** Each section lists the files and folders it owns. If you need to change a file another section owns, make the smallest change you can and say so in your log and PR.
- **Shared files** (`src/openui/library.ts`, `src/lib/types.ts`, `globals.css`): add, don't rewrite. Make one small, clearly marked change.
- **Sections with subsections marked "same sitting"** must be done by one person in one go. Other subsections may be split between people, but only in the listed order.
- **Tests:** agree on the seams (the public interfaces you'll test) before writing tests, then work in vertical slices: one failing test, then code to pass it, then repeat.
- **Logic** (data queries, actions, rate limits) gets tests. **Visual components** get checked in the browser.
- **No resale code.** This repo is public. Never copy Daybench's Supabase, auth, login, packaging, license or Gumroad code into it. Only demo-mode pieces are allowed (see `docs/spec/03-architecture.md`, "What we reuse").
- **No secrets** in code, logs or commits. Keys go in `.env.local` (gitignored) and in Vercel's environment variables.
- **Throwaway scripts** go in `.scratch/`, which is gitignored.
- **Next.js 16 has breaking changes.** Before writing Next.js code, read the guide for the API you're using in `node_modules/next/dist/docs/`.

## Before you finish a session

1. Write a log entry: `docs/tracking/log/YYYY-MM-DD-s<N>-<who>.md`, using the template in `docs/tracking/log/README.md`. Use **one new file per session**, never an edit to someone else's log, so logs never conflict.
2. In the same PR, update your section's row in `docs/tracking/STATUS.md` (status, branch, PR). Change only your own row.
3. If you made a decision that changes the spec, update the spec file and add a line to `docs/spec/01-decisions.md`.
4. Open a PR into `main`. The other person reviews and merges it. Don't merge your own PR unless the other person agrees in chat.
5. If you stop partway through, the log must say exactly what's left and the PR stays a draft.

## Commits

- Write short, imperative commit messages that name the section, such as `s3: add ProfitChart component`.
- **No `Co-Authored-By: Claude` lines or other AI attribution trailers.**
- Each person commits under their own GitHub account.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
