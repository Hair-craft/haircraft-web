# Plan: test database kept up to date; WhatsApp button in a landmark (2026-12-10)

Owner, 2026-12-10: "go ahead with next step". Two small follow-ups from today's browser test work.

## 1. Browser tests bring their database up to date by themselves (tests only)

**Problem:** the browser tests' stand-in API uses the local database `hc_e2e`, which is never
migrated automatically. When the API gains a database change, every browser test fails at once
(500 everywhere) until someone migrates it by hand: today (13 behind) and 28 Oct.

**Fix:** in `playwright.config.ts`, the stand-in API's start command runs the API's migrations on
`hc_e2e` right after compiling and before starting (`typeorm migration:run` with the compiled
`dist-e2e/database/data-source.js`, `DATABASE_NAME=hc_e2e`, as the start already sets). Only ever
"run" (never revert); a migration error stops the run with a clear message instead of 247 failures.

- Touches the local test database only; never the live database (the live API runs its own
  `migration:run:prod` during deploys, unchanged).
- Check: a full browser run (expect 247/247), and the start log shows "No migrations are pending".

## 2. The floating WhatsApp button sits in a landmark (shop, tiny)

**Problem:** the accessibility checker notes on every page that the floating WhatsApp button is
outside the page's landmarks (header, main, footer), so screen-reader users jumping by landmark
can't reach it that way. Moderate, not serious; Lighthouse still scores 100.

**Fix:** wrap the button in `<aside aria-label="WhatsApp">` (a "complementary" landmark).
No change to how it looks or where it sits.

- Check: the accessibility test's "region" note disappears on every page; full browser run;
  Lighthouse accessibility stays 100.
- Deploy: storefront only, the usual script.

Effort: under an hour plus one full run (about 12 min). Risk: low.
