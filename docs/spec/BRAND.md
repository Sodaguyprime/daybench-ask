# Daybench Ask: brand standard

**Read this before you design, build or write any UI.** Every value here comes from a reference (the Source column). If a value isn't here, don't invent it: add it here first, with its source.

## The idea
**Who it's for:** the owner of a small service business (cleaning, AC, pest control) who runs the day from their phone.
**In one line:** a warm, calm workspace you *ask*, and it shows you the answer as a screen. Cozy, like a notebook on a café table, never like an admin panel.

## References
| Role | Site | What we take | Extracted (gitignored) |
|---|---|---|---|
| **Anchor** (whole system) | [Craft](https://www.craft.do/) | Fonts (free matches), colours, radii, shadows, buttons, pastel panels, floating pill nav | `.scratch/design/refs/craft/` |
| Piece | [Daybridge](https://daybridge.com/) | Calendar event blocks (tinted fill plus an inset ring of the same hue), easing curves | `.scratch/design/refs/daybridge/` |
| Dropped | [Cal.com](https://cal.com/) | Nothing: monochrome and Daybridge covers the calendar | `.scratch/design/refs/cal/` |

We take Craft's *system*, not its page: no Craft logo, copy, illustrations, textures or font files.

## Voice
Plain, short, friendly. Speak like a helpful manager, not software: "Ravi's free Thursday morning", not "1 resource available". Use sentence case everywhere and no exclamation marks. Numbers are exact (from the store, never written by the model).

## Colour tokens
Light is the default (Craft is light, 64% `#fcf9f7`). A dark theme mirrors every role; see **Dark theme** below (D40).

| Token | Hex | Use | Source |
|---|---|---|---|
| `--page` | `#fcf9f7` | App background | Craft page bg (63.6%) |
| `--surface` | `#ffffff` | Cards, sheets, nav bar, inputs | Craft cards |
| `--ink` | `#030302` | Text, primary button fill, icons | Craft text (45.5%) |
| `--ink-soft` | `#41403f` | Secondary headings (ink @75%) | Craft text @75% |
| `--muted` | `#5a5958` | Supporting text, **placeholders**, labels (ink @65%, 6.7:1 on page) | Craft text @65% |
| `--line` | `rgb(0 0 0 / 0.1)` | Borders, dividers | Craft borders (black @10–12%) |
| `--line-strong` | `rgb(0 0 0 / 0.12)` | Input borders, 2px rings | Craft borders |
| `--fill` | `rgb(0 0 0 / 0.06)` | Hover on white, neutral tags, segmented controls | Craft neutral tag fill (see Tag) |

**Area pastels** (one per area; panels, icon tiles, chips, calendar blocks). Ink text only on these, because muted text drops under 4.5:1 on blue and green.

| Area | `--{area}` panel | `--{area}-tint` inner | `--{area}-deep` ring/border | Source |
|---|---|---|---|---|
| Schedule (`sched`) | `#afc3f3` | `color-mix(in srgb, #afc3f3 20%, #fff)` | `#3d5793` | Craft "Write" panel / navy card border |
| Money (`money`) | `#9bd8a9` | `#f3fbf5` | `#a5d4b3`* | Craft "Imagine" panel, inner card, card border |
| Customers (`cust`) | `#ffdbc5` | `#fff3e7` | `#e3c2af` | Craft peach window, inner, window edge |
| Documents (`docs`) | `#fde99b` | `#fefdd2` | `#d6d5b1` | Craft avatar yellow, yellow card |
| Alerts (`alert`) | `#f5e2f2` | `#f5e2f2` | `#fe7b76` | Craft pink card fill / border |

\* As a decorative ring only. Ring and border colours never carry meaning alone; the label always says it (WCAG 1.4.1).

**Staff colours** on the calendar cycle through the five panels in the order sched, money, cust, docs, alert.

**Brand colour from Settings:** it maps to `--brand`, default `--ink`. It recolours only the primary button and the active nav item, the same places Craft puts its black.

## Dark theme
Craft has no dark theme, so these values are **derived from the light roles** (same roles, warm darks instead of cool greys), not taken from a reference. Contrast figures are computed with the WCAG formula in `src/lib/color.ts`. Set on `<html data-theme="dark">` by a head script before first paint. The owner picks Device, Light or Dark in Settings, or flips it from the moon/sun button (mobile top bar, desktop sidebar). The choice is kept in this browser (`daybench-ask:theme`), apart from the business data. Tokens live in `globals.css` under `:root[data-theme="dark"]`; `dark:` utilities follow the same attribute.

| Token | Dark value | Why |
|---|---|---|
| `--page` | `#151413` | Warm near-black; also the phone browser bar |
| `--surface` | `#201e1c` | One step up from page, so cards separate without borders |
| `--ink` | `#f2efea` | Warm off-white, 16:1 on page, 14.5:1 on surface |
| `--ink-soft` | `#cdc8c2` | |
| `--muted` | `#a8a29b` | 6.6:1 on surface, 7.3:1 on page |
| `--line` / `--line-strong` / `--fill` | white @10% / 16% / 7% | The light values, inverted |
| `--brand` | custom colour mixed 45% into ink | `text-white` maps to surface, so text on brand turns dark; the lightened fill keeps it at 5.6:1 or more for every preset |
| `--scrim` | black @60% (light: @40%) | Dialog backdrop; never ink, which turns light |
| Area panels | sched `#2a3a5e`, money `#24452f`, cust `#4d3527`, docs `#4a4220`, alert `#4a2a45` | Deep versions of the same hues: ink text on them is 8.8:1 (docs) to 10.7:1 (alert). Tints mix 45% into surface; `-deep` rings get lighter (`#8fa8e6`, `#5f9f72`, `#c9a088`, `#b8ab6a`) |

The brand colour from Settings is set as `--brand-custom` (left unset for the default ink); CSS derives `--brand` per theme. Shadows stay black: on dark, the surface step does the lifting.

## Type
Three fonts (the limit). Craft's own fonts are licensed (Untitled Sans and Untitled Serif by Klim), so we use the closest free matches.

| Role | Font | Weights | Source |
|---|---|---|---|
| Body, UI, numbers | **Hanken Grotesk** | 400, 500, 600 | Free match for Untitled Sans (neutral grotesk, open apertures) |
| Display (page titles, answer headline, empty states) | **Newsreader** (opsz) | 400, 400 italic | Free match for Untitled Serif (moderate contrast, book-like) |
| Arabic (everything when `lang=ar`) | **IBM Plex Sans Arabic** | 400, 500, 600 | Kept from Daybench; Arabic has no serif display, so it uses Plex at 500 |

Replaces Inter and Plus Jakarta Sans (audit: overused).

| Style | Font | Size / line-height | Weight | Tracking | Source (Craft, scaled for app) |
|---|---|---|---|---|---|
| `display` | Newsreader | 36px / 1.15 (28px phone) | 400 | -0.03em | Craft h2 36/1.22/-0.03 |
| `title` | Newsreader | 28px / 1.2 (24px phone) | 400 | -0.02em | Craft h3 28/1.2/-0.02 |
| `accent` | Newsreader italic | inherits | 400 | -0.03em | Craft italic phrase in headings: one or two words, never a whole line |
| `lead` | Hanken | 18px / 1.4, `--muted` | 400 | -0.02em | Craft lead 18/1.4 @65% |
| `body` | Hanken | 16px / 1.4 | 400 (500 strong) | -0.02em | Craft body 16/1.4 |
| `label` | Hanken | 14px / 1.5 | 500 | 0 | Craft 14/1.5 |
| `eyebrow` | Hanken | 13px / 1.5, uppercase | 500 | 0.02em | Craft "WRITE" (16px, scaled down) |
| `small` | Hanken | 12px / 1.5 | 400 | 0 | Craft 12/1.5. **The floor: nothing under 12px** (audit P2) |
| `hero` (landing only) | Newsreader | 66px / 1.0 (56px tablet, 44px phone) | 400 | -0.03em | Craft h1 66/1.0/-0.03 (D46) |
| `section` (landing only) | Newsreader | 46px / 1.22 (34px phone) | 400 | -0.03em | Craft h2 46/1.22/-0.03 (D46) |

Money and counts keep `.num` (tabular numerals) in Hanken.

## Shape and depth
| Token | Value | Use | Source |
|---|---|---|---|
| `--radius-panel` | 32px | Area panels, answer-screen frame | Craft big panels |
| `--radius-card` | 24px | Cards, sheets, dialogs | Craft (most used, 83) |
| `--radius-control` | 14px | Inputs, inner cards, chip buttons, menu items | Craft (52) |
| `--radius-block` | 8px | Calendar event blocks | Daybridge blocks (7.68–8px) |
| `--radius-tag` | 4px | Tiny tags ("Cooking", "Inbox") | Craft (15) |
| pill | 9999px | Primary buttons, nav bar, avatars | Craft buttons, nav |
| `--shadow-soft` | `0 3px 10px rgb(0 0 0/.08), 0 20px 40px rgb(0 0 0/.05)` | Cards that float on the page | Craft card shadow |
| `--shadow-bar` | `0 4px 16px rgb(0 0 0/.08)` | Floating nav, ask bar | Craft nav pill |
| `--shadow-lift` | `0 2px 6px rgb(0 0 0/.12), 0 12px 28px rgb(0 0 0/.1)` | Suggestion chips and Home's glance card: a darker float so they pop off the page | D43 |
| `--shadow-pop` | `0 12px 12px 2px rgb(0 0 0/.1), 0 2px 4px -1px rgb(0 0 0/.06)` | Menus, popovers | Craft popover |

Rule: a card gets **either** a shadow **or** a border, not both (Craft cards on page use shadow; cards on a pastel panel use neither).

## Layout
Keep Daybench's layout and breakpoints. These are the rearrangements:
- **Floating pill bar.** The desktop top bar becomes a white pill (`--shadow-bar`) floating 16px from the top, inset from the page edges. The sidebar stays and collapses as before (Craft nav).
- **Ask bar.** On Home, the ask bar sits in a white pill with `--shadow-bar`, and the suggestion chips sit under it as `--radius-control` tinted buttons (Craft "Start Building" buttons).
- **Area panels.** Home groups each area's cards on its pastel panel (`--radius-panel`, 40–48px padding), with white inner cards (`--radius-card`, no shadow) (Craft "Imagine" panel). Exception (D42): Home's "Today at a glance" is a single white card with `--shadow-lift`, no pastel panel.
- **Mobile.** The bottom tab bar becomes a floating white pill (`--shadow-bar`) above the safe area. Tab labels are 12px.
- **Landing page (`/`, D46).** daybench-site's section order and rhythm: 1248px wrap, sections 96–128px apart, alternating 7/5 feature rows, a floating white pill header, and an ink closing band on `--radius-panel`. No eyebrows above headings. Its pictures are real captures of answer panels (`src/components/landing/shots/`), each framed as a macOS app window (`mac-window.tsx`: white title bar, `--window-close/min/max` lights, `--radius-control`) so it reads as a picture of the app; retake them when the answer screens change. The hero is centred text with the app drawn below it, full width, on a laptop with a phone in front (`devices.tsx`, after daybench-site; `--device-*` tokens), both always whole. The laptop capture is taken at 1024×640 so its text reads at close to real size; under 640px only the phone shows, large. The landing page has no live demo; its buttons open the app.
- Content max width is 1120px. Card padding is 24px (16px on phone).
- RTL: logical properties only (`ms-`/`me-`/`ps-`/`pe-`, `start`/`end`). Never `left`/`right`.

## Components
| Component | Spec | Source |
|---|---|---|
| Primary button | `--brand` fill, white text, pill, 16px/500, `min-h-11`, 24px x-padding | Craft "Try Craft Free" |
| Secondary button | White @40% on pastel / `--surface` on page, ink text, pill, `--shadow-soft` | Craft "Learn more", "Continue on web" |
| Chip button (suggestions) | Solid `--chip-{area}` fill: deeper shades of the area hues (sched `#3f68c4`, money `#2b7a44`, cust `#e8935f`, docs `#f2c641`), text `--chip-{area}-ink` white or black, whichever reads better (5.3:1 or more), 14px/600, `--shadow-lift`, 18px corners (a little rounder than `--radius-control`, D45), `min-h-11`. Same in both themes | D43 (was the pale `--{area}` fill with ink text, Craft "Blog Publisher" buttons) |
| Card | `--surface`, `--radius-card`, 24px padding, `--shadow-soft` on page | Craft inner cards |
| Card header | Icon (20px, line, ink) + `body` at 500 | Craft "MCP connections" |
| Input | `--surface`, 1px `--line-strong`, `--radius-control`, `min-h-11`, placeholder `--muted` | Craft border tokens |
| Tag | `--{area}-tint` or `rgb(0 0 0/.06)`, `--radius-tag`, 12px `--muted` | Craft "Cooking" tags |
| Calendar block | `--{staff}` fill, 1px inset ring `--{staff}-deep` at 40%, `--radius-block`, title 12px/500 ink, time 12px ink-soft | Daybridge blocks |
| Day off (calendar) | `--page` fill with `--muted` "Off" label (replaces the hatch) | Craft page tone |
| Avatar stack | Pastel circles, 32px, overlapping by 8px | Craft "Community" row |
| Focus | 2px `--ink` outline, 2px offset, on every control | Keeps the Daybench behaviour; Craft `--ring` is too faint for AA |

## Signature element
**The answer panel.** When the owner asks something, the answer screen lands on the matching area's panel in the same solid `--chip-{area}` colour as the suggestion chip, with `--chip-{area}-ink` text (D45; was the pale pastel) (schedule blue, money green, customers peach, documents yellow), with a Newsreader headline ending in an italic word ("Ravi is free *Thursday*"). It's Craft's colour-blocked feature panel, turned into our product's core moment.

## Motion
| Token | Value | Use | Source |
|---|---|---|---|
| `--ease-out` | `cubic-bezier(.23, 1, .32, 1)` | Enter, panels, sheets | Daybridge `--ease-out-quint` |
| `--ease-house` | `cubic-bezier(.2, .7, .64, 1.1)` | Small presses, chip taps (slight overshoot) | Daybridge `--ease-house` |
| Durations | 150ms press, 250ms panel, 350ms answer screen | | S7.4 chooses within these |

**In code (S7.4):** `animate-rise` (answer panel, 350ms), `animate-enter` (blocks, pills, toasts, 250ms), `animate-fade` (screens, backdrops), `animate-sheet` (dialogs), and the `press` utility (scale .97 on `:active`, `--ease-house`, 150ms). Each streamed answer block rises in once as it arrives (`.answer-stack`). CSS only: no motion library.

Reduced motion: swap movement for a 150ms opacity fade. Never `transition: none !important` globally (audit P2).

## Imagery
No photos or illustrations. The product UI *is* the imagery: answer screens, cards and the calendar. Icons: the existing line icon set at 1.5px stroke, ink.

## Accessibility
- Body text is ≥ 4.5:1 (ink 19:1 and muted 6.7:1 on page). Text on pastels is ink only.
- Controls are 44px (`min-h-11`), up from 36px (audit P3). Nothing under 12px.
- Visible focus everywhere, and colour never stands alone.
- RTL mirrors via logical properties. Arabic swaps the whole font stack to Plex.

## Checklist (before any UI PR)
- [ ] Only tokens from this file; no raw hex, px radii or shadows in components
- [ ] Ink text on pastel; muted only on page, surface or tints
- [ ] Nothing under 12px; controls ≥ 44px
- [ ] Card has shadow **or** border, not both
- [ ] Serif only for display/title/accent
- [ ] Checked at phone width, in Arabic (RTL) and in dark mode
- [ ] Reduced-motion variant for anything that moves

## Where things live
| What | Where |
|---|---|
| Tokens (`@theme`) | `src/app/globals.css` (S7.2). Tailwind's `rounded-sm…3xl` and `shadow-lg/xl` are remapped to the radii and `--shadow-pop` above, so old classes follow. `bg-surface` is the page tone (a soft fill), `bg-white` is the card surface. `navy-*` classes are legacy aliases of `brand-*`; new code uses `brand-*` |
| Fonts | `src/app/layout.tsx` via `next/font/google` (S7.2) |
| Area/staff colours | `src/lib/color.ts`: `staffTone(id, employees)` gives a staff member's fill, tint and ring classes (calendar blocks, timeline, team avatars) |
| Chart colours | `income-chart.tsx` reads CSS variables (S7.2, audit P2) |
| Shell (pill bar, tabs) | `src/components/app-shell.tsx` (S7.3) |
| Base components | `src/components/ui.tsx` |
| Audit | `docs/spec/ui-audit.md` |
