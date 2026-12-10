# Plan: bring the browser tests up to date (2026-12-10)

Owner, 2026-12-10: "go ahead with next step" → full browser run (Playwright, local only).

## Result

- First run void: the local test database `hc_e2e` was 13 migrations behind (30/43), so the test
  API answered 500 everywhere (as on 2026-10-28). Migrated to 43/43; run repeated.
- **233 of 247 passed, 13 failed, 1 did not run** (9.4 min). Last full run before this: 31 Oct.
- **None of the 13 comes from this week's changes**, and the live shop is right in each case.
  The tests were written before later owner-approved changes, or the test data differs:

| # | Test | Why it fails | Since |
|---|---|---|---|
| 1 | Shipping/FAQ show the delivery charge | The catch-up migration `FreeDeliveryFaq` rewrote the **test** DB's FAQ answer to "free on every order"; the test API charges ₹99. Live FAQ says ₹49 below ₹599 (correct, fixed by hand 9 Dec) | today (test data) |
| 2 | Hero: words on the left | Looks for "100% Real Human Hair" exactly; the badge reads "✦ 100% Real Human Hair" | 26 Nov |
| 3 | Hero on a tablet (timeout) | Finds the photo by `hero-banner-desktop.webp` in the `<img>`; the fallback `<img>` is the phone picture since the phone crop (the desktop one comes from `<source>`) | 4 Dec |
| 4 | Home photos are fixed | Same as 3 | 4 Dec |
| 5 | Hero slideshow | Expects one h1 per slide check; follows from the slideshow and site words changes | 8 Dec |
| 6 | Before and after | Expects the slider to start at 20; it starts at 50 | after 25 Nov |
| 7 | Customer favourites | Expects 1, finds 2 (now "New arrivals" tabs) | after 27 Nov |
| 8 | Phone: product rings (timeout) | Looks for the old carousel element inside Customer favourites | after 23 Nov |
| 9 | Shop by concern | Expects 2 concern links, finds 3 (test data) | test data |
| 10 | Best sellers | Badge not found on the ticked product (test data or layout) | to check |
| 11 | Guide: Shop the look | Expects `/shop/toppers-on-head`; links are `/shop/topper-slug` (live slug, 200) since the SEO audit | 2 Dec |
| 12 | Product: structured data | Looks for type `Product`; pages use `ProductGroup` + variants since the SEO audit | 2 Dec |
| 13 | SEO: offers per option | Same as 12 | 2 Dec |

## Proposed work (tests and test data only; no shop code, nothing to deploy)

1. Test data: reset the test DB's delivery FAQ answer to the shop's wording (`FaqDefaults` text with
   the test API's amounts), and make the info-pages test independent of stored FAQ text.
2. Update tests 2–8 and 11–13 to the current, approved page (badge text with the star, photo by
   `<picture>`/`<source>`, slider start 50, "New arrivals" tabs, ProductGroup offers, current slugs
   from `shopLinks` instead of fixed strings).
3. Tests 9–10: find the leftover data (concern and best-seller ticks) and make the tests set what
   they need at the start, so earlier runs can't affect them.
4. Re-run the changed files, then the full suite; record the result here and in status.

Risk: none for customers (no shop code). Effort: about an hour plus two runs (about 25 min).
