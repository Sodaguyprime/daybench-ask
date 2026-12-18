# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **In the story:** the owner of a small home-services business (cleaning, AC servicing, pest control, handyman) with 3–6 staff. Busy, on their phone half the day, dislikes clicking through menus. Their customers use the public booking page.
- **Who opens the shared link (Dec 2026):** Burn The Chat buildathon judges, who score usefulness, interface fit and UX polish (1–5 each), and voters whose upvotes decide "Hottest Build". The landing page speaks to them, using the owner as the story.

## Product Purpose
Daybench Ask is a demo of Daybench (bookings, staff, customers, money) rebuilt around one idea: **the answer is the interface**. The owner asks a question and gets a working screen back, not a paragraph. Success is a live link where anyone taps a suggested question and gets a working, streaming screen in seconds, and every tap changes real data.

## Positioning
OpenUI on both sides: the owner asks and gets a working screen; the customer asks on the booking link and gets a booking screen. The model only picks components and passes parameters; the components read the live data, so numbers are never written by the model.

## Operating Context
- Runs in the browser on a sample business, Brightside Home Services. Changes stay in the browser; "Reset demo" restores the sample.
- Six suggestion chips replay saved answers (instant, free, work with `ASK_LIVE=0`). Typed questions go to the model with per-visitor and daily limits.
- Normal pages (Calendar, Bookings, Customers, Team, Money) show that changes are real.
- Built for the Burn The Chat buildathon (Application track); submissions close Dec 20, 2026, 11:59 PM PT.

## Capabilities and Constraints
- Four areas: schedule, money, customers, staff documents (`docs/spec/02-product.md`).
- English and Arabic (RTL), light and dark themes, phone first.
- Public repo: no resale code from Daybench (Supabase, auth, licensing, packaging, Gumroad, pricing, buying flows).
- Next.js 16 on Vercel, live at daybench-ask.vercel.app.

## Brand Commitments
- Name: **Daybench Ask**. Tagline: "Ask your business a question. Get the screen you need, not a paragraph."
- Voice: plain, short, friendly, sentence case, no exclamation marks (`docs/spec/BRAND.md`).
- Visual system: `docs/spec/BRAND.md` is binding.

## Evidence on Hand
- The working app and its saved chip answers; screenshots in `docs/screenshots/`.
- There are **no** real customers, testimonials, usage numbers, pricing or accounts. Never invent them.

## Product Principles
1. Show, don't describe: the product's own screens are the proof.
2. Real data only: every number comes from the store, every button does something.
3. One question, one screen: no chat transcripts.
4. Calm and cozy, never an admin panel.

## Accessibility & Inclusion
WCAG AA contrast, 44px controls, nothing under 12px, visible focus, RTL via logical properties, a reduced-motion variant for anything that moves (`docs/spec/BRAND.md`).
