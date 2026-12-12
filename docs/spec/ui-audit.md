# UI audit before the restyle (S7.1)

Audit of the UI copied from Daybench, run on 2026-12-12 with impeccable (`detect` against the running pages, plus a code scan). **No fixes in S7.1.** The tasks below are for S7.2+7.3 and S7.5.

## Audit health score

| # | Dimension | Score | Key finding |
|---|---|---|---|
| 1 | Accessibility | 3 | The search placeholder is 3.2:1 (needs 4.5:1); 9–11px labels |
| 2 | Performance | 3 | Nothing serious; the store loads client-side, by design |
| 3 | Theming | 2 | Tokens exist, but the chart and calendar hatch hard-code hex values; one hard-coded theme colour |
| 4 | Responsive design | 3 | Works phone to desktop; 14 controls at `min-h-9` (36px) |
| 5 | Implementation integrity | 3 | Coherent and consistent, but generic: Inter and Plus Jakarta Sans are flagged as overused |
| **Total** | | **14/20** | **Good**: a solid base for a re-skin |

## Integrity verdict
**Pass.** One small token set (`--navy` plus tints, ink, muted, line, surface) is used consistently, `rounded-lg` dominates (31 uses), and the layout is clean. The weakness is personality: Inter for body text and Plus Jakarta Sans for headings are the most common generated-UI pairing, which is exactly what the cozy restyle replaces.

## Findings

**[P1] Placeholder contrast.** `components/ui.tsx:125` uses `placeholder:text-muted/70`, which renders #8d8f94 on white at 3.2:1 (WCAG 1.4.3). Use a token with at least 4.5:1. → S7.2

**[P2] Hard-coded colours outside the tokens.** `income-chart.tsx:41,48,57,81` (#e4e6eb, #5c5f66, #fff), `calendar/page.tsx:14` (hatch #f1f2f4/#fff) and `layout.tsx:34` (themeColor #ffffff). These won't follow the new palette. Move them all to CSS variables, reading them with `getComputedStyle` for Recharts. → S7.2

**[P2] The global reduced-motion kill** in `globals.css:60` sets `transition: none !important` on everything. That also removes useful state feedback. Replace it with per-animation reduced variants (fades instead of movement) when motion lands. → S7.4

**[P2] Tiny text.** 9px in `calendar/page.tsx:212`, and 11px in the calendar, mobile tab labels (`app-shell.tsx:155`) and `schedule-glance.tsx:73`. A cozy look wants 12px minimum. → S7.2

**[P2] Repeating-stripe hatch** for days off on the calendar (flagged by the detector). Swap it for a soft tinted fill from the new palette. → S7.3

**[P3] 36px controls** (`min-h-9`, ×14). That passes WCAG 2.5.8 (24px), but 44px is better for thumbs. Raise them where the layout allows. → S7.3

## Patterns
- **Radii:** `rounded-lg` (31), `rounded-full` (17), `rounded-xl` (12). The restyle can mostly remap the radius tokens instead of editing classes.
- **Shadows:** almost none (4 uses). "Soft & rounded" will add a soft elevation scale.
- **Colour:** three colours by design (white, black, navy). The cozy brief adds warm neutrals plus pastel accents, one per area (schedule, money, customers, documents).

## What works (keep it)
- A visible `:focus-visible` ring everywhere, and logical properties (`ms-`/`me-`/`ps-`, `text-start`) for RTL.
- Mostly 44px controls (`min-h-11`), and a thumb-reachable mobile tab bar with safe-area padding.
- Tabular numbers for money (`.num`), and a brand colour that re-themes from Settings.

## Recommended order
1. **S7.2 tokens** (P1 contrast, P2 hard-coded colours, P2 tiny text) via `$impeccable typeset` and `$impeccable colorize`
2. **S7.3 layout** (hatch, 44px targets) via `$impeccable layout`
3. **S7.4 motion** (reduced-motion variants) via `$impeccable animate`
4. **S7.5** via `$impeccable polish`
