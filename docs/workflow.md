# Workflow: two people, no collisions

## One-time setup
- Ammar adds the friend as a collaborator on `Sodaguyprime/daybench-ask`.
- Every section in `docs/plan/sections.md` gets a GitHub issue named after it, like "S2 · Schedule & availability", labelled `section`.
- Protect `main`: changes arrive only through PRs.

## The loop for one section

1. **Pick** a section marked `Ready` in `docs/tracking/STATUS.md`.
2. **Claim** it by assigning yourself to its issue. If it's already assigned, pick another.
3. **Branch** from up-to-date `main`:
   ```
   git switch main
   git pull
   git switch -c s2-schedule
   ```
4. **Work** inside the files your section owns. Commit often, as `s2: …`.
5. **Finish**: write a session log, update your STATUS row, then open a PR with "Closes #<issue>". The PR body has what changed, how to test it and the log link.
6. **Review**: the other person reads it, runs it and merges it. Squash merge keeps `main` readable.
7. **Tell** the other person what's now unblocked.

## Splitting a section
If a section's subsections aren't "same sitting", you can take 3.1 and leave 3.2. Say so in the issue, write your log, and the next person continues from your branch or from `main` after your PR merges.

## Shared files
`src/openui/library.ts`, `actions.ts`, `prompt.ts`, `src/lib/types.ts` and `globals.css`: add a line, don't rewrite. If two PRs both add lines, the second one rebases:
```
git fetch
git rebase origin/main
```
Keep both lines.

## When you're stuck
Write it in the issue and in your log, then ask. Don't sit on it for more than about an hour.
