# Status: test database kept up to date; WhatsApp button in a landmark (2026-12-10)

Owner, 2026-12-10: "Yes" on [the plan](../plan/2026-12-10-test-db-and-whatsapp-landmark.md).
Built, not committed or deployed.

## Changes

- `playwright.config.ts`: the stand-in API's start command runs
  `typeorm migration:run -d dist-e2e/database/data-source.js` (with `DATABASE_NAME=hc_e2e` from
  the server's env) after compiling and before starting. Run only, never revert. Checked on its
  own: it finds all 43 compiled migrations and reports "No migrations are pending" (exit 0).
- `whatsapp-button.tsx`: the floating button inside `<aside aria-label="WhatsApp">`; no change in
  look or position. `whatsapp.spec.ts`: on every shop page checked, the button is in that landmark.

## Checks

- Unit 401/401; type check and lint clean.
- Full browser run on a fresh build: **247 of 247 passed** (8.0 min), including the phone speed
  project.
- Accessibility notes logged by the a11y tests: **0** (before: the "region" note for the WhatsApp
  button on every page).
