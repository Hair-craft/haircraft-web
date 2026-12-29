# Development docs (storefront)

How the Hair Craft storefront is planned, tracked and quality-checked. These are the same rules as the backend (`../nestjs-haircraft/dev`) and the admin panel (`../angular-haircraft/dev`).

**Progress at a glance:** [PROGRESS.md](PROGRESS.md), which shows every phase and its small steps, test results and QC sign-off.

```
dev/
├── plan/      what we intend to build: written and approved BEFORE any code
├── status/    what was actually built: written AFTER implementation
└── testing/   step-by-step manual QC guide: written AFTER implementation
```

## Lifecycle of one phase

1. **Plan:** `plan/<yyyy-mm-dd>-<slug>.md`. It is reviewed by the owner. **No code until it is marked _Approved_.**
2. **Implementation:** the developer self-tests along the way: typecheck, lint, build, unit tests, Playwright, and a screenshot click-through.
3. **Status:** `status/<yyyy-mm-dd>-<slug>.md` records what was built, deviations and why, issues fixed, verification results and limitations.
4. **Testing:** `testing/<yyyy-mm-dd>-<slug>.md` is a click-by-click guide for QC: what to open, what to do, what correct looks like, and a results table. QC never needs to read code.
5. **Tracking:** tick the phase's steps in `PROGRESS.md` and add the results.

**A phase is done only when all three documents exist and QC has signed off.**

## Naming

`<yyyy-mm-dd>` is the date the plan was first written; the status and testing files reuse it. Storefront phases are `phase-s<n>-<slug>`, e.g. `plan/2026-10-05-phase-s1-foundation.md`.

## Index

| Date       | Slug                        | Plan                                                     | Status                                                     | Testing                                                      | QC      |
| ---------- | --------------------------- | -------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------ | ------- |
| 2026-10-05 | storefront-roadmap          | [plan](plan/2026-10-05-storefront-roadmap.md) (approved) | — (tracked per phase)                                      | —                                                            | —       |
| 2026-10-05 | phase-s1-foundation         | [plan](plan/2026-10-05-phase-s1-foundation.md)           | [status](status/2026-10-05-phase-s1-foundation.md)         | [testing](testing/2026-10-05-phase-s1-foundation.md)         | Pending |
| 2026-10-05 | phase-s2-home-page          | [plan](plan/2026-10-05-phase-s2-home-page.md)            | [status](status/2026-10-05-phase-s2-home-page.md)          | [testing](testing/2026-10-05-phase-s2-home-page.md)          | Pending |
| 2026-10-05 | phase-s2b-home-redesign     | [plan](plan/2026-10-05-phase-s2b-home-redesign.md)       | [status](status/2026-10-05-phase-s2b-home-redesign.md)     | [testing](testing/2026-10-05-phase-s2b-home-redesign.md)     | Pending |
| 2026-10-06 | phase-s3-product-listing    | [plan](plan/2026-10-06-phase-s3-product-listing.md)      | [status](status/2026-10-06-phase-s3-product-listing.md)    | [testing](testing/2026-10-06-phase-s3-product-listing.md)    | Pending |
| 2026-10-06 | phase-s4-search             | [plan](plan/2026-10-06-phase-s4-search.md)               | [status](status/2026-10-06-phase-s4-search.md)             | [testing](testing/2026-10-06-phase-s4-search.md)             | Pending |
| 2026-10-06 | phase-s5-product-page       | [plan](plan/2026-10-06-phase-s5-product-page.md)         | [status](status/2026-10-06-phase-s5-product-page.md)       | [testing](testing/2026-10-06-phase-s5-product-page.md)       | Pending |
| 2026-10-06 | phase-s6-sign-in            | [plan](plan/2026-10-06-phase-s6-sign-in.md)              | [status](status/2026-10-06-phase-s6-sign-in.md)            | [testing](testing/2026-10-06-phase-s6-sign-in.md)            | Pending |
| 2026-10-06 | phase-s7-cart               | [plan](plan/2026-10-06-phase-s7-cart.md)                 | [status](status/2026-10-06-phase-s7-cart.md)               | [testing](testing/2026-10-06-phase-s7-cart.md)               | Pending |
| 2026-10-06 | phase-s8-wishlist           | [plan](plan/2026-10-06-phase-s8-wishlist.md)             | [status](status/2026-10-06-phase-s8-wishlist.md)           | [testing](testing/2026-10-06-phase-s8-wishlist.md)           | Pending |
| 2026-10-06 | phase-b9-edit-profile       | [plan](plan/2026-10-06-phase-b9-edit-profile.md)         | [status](status/2026-10-06-phase-b9-edit-profile.md)       | [testing](testing/2026-10-06-phase-b9-edit-profile.md)       | Pending |
| 2026-10-07 | phase-s9-my-account         | [plan](plan/2026-10-07-phase-s9-my-account.md)           | [status](status/2026-10-07-phase-s9-my-account.md)         | [testing](testing/2026-10-07-phase-s9-my-account.md)         | Pending |
| 2026-10-07 | phase-s10-checkout          | [plan](plan/2026-10-07-phase-s10-checkout.md)            | [status](status/2026-10-07-phase-s10-checkout.md)          | [testing](testing/2026-10-07-phase-s10-checkout.md)          | Pending |
| 2026-10-07 | phase-s11-payment           | [plan](plan/2026-10-07-phase-s11-payment.md)             | [status](status/2026-10-07-phase-s11-payment.md)           | [testing](testing/2026-10-07-phase-s11-payment.md)           | Pending |
| 2026-10-07 | phase-s12-my-orders         | [plan](plan/2026-10-07-phase-s12-my-orders.md)           | [status](status/2026-10-07-phase-s12-my-orders.md)         | [testing](testing/2026-10-07-phase-s12-my-orders.md)         | Pending |
| 2026-10-07 | phase-s13-reviews           | [plan](plan/2026-10-07-phase-s13-reviews.md)             | [status](status/2026-10-07-phase-s13-reviews.md)           | [testing](testing/2026-10-07-phase-s13-reviews.md)           | Pending |
| 2026-10-07 | phase-s13b-review-photos    | [plan](plan/2026-10-07-phase-s13b-review-photos.md)      | [status](status/2026-10-07-phase-s13b-review-photos.md)    | [testing](testing/2026-10-07-phase-s13b-review-photos.md)    | Pending |
| 2026-10-07 | phase-s14-information-pages | [plan](plan/2026-10-07-phase-s14-information-pages.md)   | [status](status/2026-10-07-phase-s14-information-pages.md) | [testing](testing/2026-10-07-phase-s14-information-pages.md) | Pending |
| 2026-10-07 | phase-s15-seo-performance   | [plan](plan/2026-10-07-phase-s15-seo-performance.md)     | [status](status/2026-10-07-phase-s15-seo-performance.md)   | [testing](testing/2026-10-07-phase-s15-seo-performance.md)   | Pending |
| 2026-10-08 | phase-s15b-seo-content      | [plan](plan/2026-10-08-phase-s15b-seo-content.md)        | [status](status/2026-10-08-phase-s15b-seo-content.md)      | [testing](testing/2026-10-08-phase-s15b-seo-content.md)      | Pending |
| 2026-10-08 | phase-s16-launch-readiness  | [plan](plan/2026-10-08-phase-s16-launch-readiness.md)    | —                                                          | —                                                            | Pending |
| 2026-10-31 | redesign-emerald            | [plan](plan/2026-10-31-redesign-emerald.md)              | [status](status/2026-10-31-redesign-emerald.md)            | [testing](testing/2026-10-31-redesign-emerald.md)            | Pending |
| 2026-12-10 | phone speed: other pages (fonts) | [plan](plan/2026-12-10-phone-speed-other-pages.md) | [status](status/2026-12-10-phone-speed-other-pages.md) | | Deployed 2026-12-10 |
| 2026-12-10 | quiet bot errors (fake server-action ids) | [plan](plan/2026-12-10-quiet-bot-errors.md) | [status](status/2026-12-10-quiet-bot-errors.md) | | Deployed 2026-12-10 |
| 2026-12-10 | accessibility check (audit + review button name) | — | [status](status/2026-12-10-accessibility-check.md) | | Deployed 2026-12-10 |
| 2026-12-10 | launch readiness for search (read-only) | — | [status](status/2026-12-10-launch-readiness-seo.md) | | 67/68 ready (4 text fixes deployed); concern text (admin) and Merchant Center shipping for the owner |
| 2026-12-10 | browser tests catch-up | [plan](plan/2026-12-10-browser-tests-catch-up.md) | [status](status/2026-12-10-browser-tests-catch-up.md) | | Done: 245/247 (1 kept on purpose: hero h1 finding) |
| 2026-12-10 | hero heading on every banner | [plan](plan/2026-12-10-hero-heading.md) | [status](status/2026-12-10-hero-heading.md) | | Deployed 2026-12-10 (`386695e`); JS budgets raised (test only) |
| 2026-12-10 | test DB auto-migrate; WhatsApp landmark | [plan](plan/2026-12-10-test-db-and-whatsapp-landmark.md) | [status](status/2026-12-10-test-db-and-whatsapp-landmark.md) | | Deployed 2026-12-10 (`9941e61`); 247/247 |
| 2026-12-10 | less JavaScript on every page | [plan](plan/2026-12-10-trim-shared-javascript.md) | [status](status/2026-12-10-trim-shared-javascript.md) | | Deployed 2026-12-10 (`12cb88a`); product Lighthouse 92–97, TBT 13–132 ms |
| 2026-12-10 | concern description with many categories | [plan](plan/2026-12-10-concern-description.md) | [status](status/2026-12-10-concern-description.md) | | Deployed 2026-12-10 (`ab6ee63`); staff fix the title in the admin |
| 2026-12-16 | forward common policy and sign-in addresses | [plan](plan/2026-12-16-policy-and-login-redirects.md) | [status](status/2026-12-16-policy-and-login-redirects.md) | | Deployed 2026-12-16 (`30e0d9e`); 7 sample addresses 308 on live |
| 2026-12-29 | Size & fit guides (toppers, wigs, FAQ) | [plan](plan/2026-12-29-size-and-fit-guides.md) | [status](status/2026-12-29-size-and-fit-guides.md) | [testing](testing/2026-12-29-size-and-fit-guides.md) | Built and tested locally; waiting for deploy approval |
