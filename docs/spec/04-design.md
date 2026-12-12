# 04 · Design

## Brief

**Cozy, soft and rounded.** Think Notion meets a coffee shop: pastel accents, generous rounded corners, a friendly sans-serif, soft shadows and warm off-white surfaces.

**Keep what works.** Ammar likes how Daybench looks today. Keep the information layout and the responsiveness. Rearrange and re-skin so it clearly reads as its own product, not the same app recoloured.

## Rules

- Same breakpoints and the same responsive behaviour as Daybench; nothing may break on phone, tablet or desktop.
- **Up to 3 fonts**: one for body text, one for headings, and one slot reserved for Arabic, which must support Arabic glyphs or be paired with an Arabic font that does.
- Every colour, radius, shadow and font comes from **design tokens** in `globals.css` (Tailwind 4 `@theme`). Components use tokens only, never hard-coded values, so domain sections can build before the restyle lands.
- Only logical properties, so RTL works later.
- The generated screens are the hero. Streaming should feel calm: components fade and rise in, and skeletons are soft, not flashing.
- Motion respects `prefers-reduced-motion`.
- Meet WCAG AA contrast, even with pastel colours.

## Process (Section 7, using Ammar's chosen skill stack)

1. **impeccable**: guardrails and an audit of the copied UI.
2. **design-taste**: find real "soft & rounded cozy" reference sites, extract their styles and write `docs/spec/BRAND.md`. The reference-derived system wins any conflict with other skills.
3. **frontend-design** and **emil-design-eng**: apply the tokens and rearrange the shell, ask home and answer view, then polish the details.
4. **motion-framer**: streaming reveal, screen transitions, chip and mic micro-interactions.
5. **impeccable** review pass at the end.

Never run `impeccable hooks on` or anything else that writes to `settings.json` without asking Ammar.

## "Rearranged, not rebuilt" ideas, to try in 7.3
- Turn the sidebar into a slim rounded rail with icons and the ask bar on top.
- Make Home ask-first: a big rounded ask bar in the middle, with chips as soft pills under it.
- Put cards on a warm off-white canvas, with bigger radii, softer borders and pastel category colours (schedule, money, customers, documents each get one).
- Make the answer view a centred column with the question as a pill at the top and follow-up chips at the bottom.
