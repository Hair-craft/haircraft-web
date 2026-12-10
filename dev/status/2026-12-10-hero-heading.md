# Status: the home page keeps its main heading on every banner (2026-12-10)

Owner, 2026-12-10: "Yes you can" on [the plan](../plan/2026-12-10-hero-heading.md). Built, not
committed or deployed.

## Change

- `HeroSlides` (`hero-slides.tsx`): optional `heading` and `headingSlide`. While another slide
  than `headingSlide` shows, `heading` is rendered (screen-reader-only), so the page always has
  exactly one h1.
- `Hero` (`hero.tsx`): passes `<Headline className="sr-only">` (the staff's words) and the stylist
  slide's position. Banner 1 switched off: unchanged (the hidden copy as before).
- No change to looks, motion, pictures or the admin.

## Checks

- Unit 401/401; type check and lint clean.
- Slideshow test extended (banner 2: one h1 with the headline; back on banner 1: one, visible).
- Full browser run on a fresh build: **246 of 247**. The accessibility checker (axe, the engine in
  Lighthouse) on the home page with banner 2 showing: no serious issues (only the known moderate
  "WhatsApp button outside a landmark" note every page has).
- The one failure is the phone speed project's **JavaScript budget**, which ran for the first time
  since 31 Oct: home 246 kB (budget 240), product 189 kB (budget 185). Not from this change (the
  product page is untouched; this adds a few dozen bytes to a chunk home already loads). Budgets set
  7 Oct. The real speed figures are within budget: LCP 1.2–1.9 s, CLS 0–0.001, TBT within guard.
  Owner's choice: raise the two budgets to today's sizes plus a small margin, or trim JavaScript.

## JavaScript budgets raised (owner, 2026-12-10: "go ahead with raising the limits")

`tests/e2e/vitals.mobile.spec.ts`: home 240 → **255 kB**, other pages 185 → **195 kB** (measured
246 and 189). Phone speed project re-run on its own: passed (home LCP 1.9 s, others 1.2–1.4 s,
CLS 0–0.001). Note: product TBT 648 ms against its 650 ms guard (a slow-phone figure that varies
run to run; was 570 in the previous run), worth watching. Test only; nothing to deploy.
