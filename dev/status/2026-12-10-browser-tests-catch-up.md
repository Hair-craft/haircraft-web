# Status: browser tests brought up to date (2026-12-10)

Owner, 2026-12-10: "go ahead" on [the plan](../plan/2026-12-10-browser-tests-catch-up.md).
Tests and local test data only; no shop code changed; nothing to deploy.

## Result

Full run: **245 of 247 passed** (7.3 min). Before: 233.
- 1 failed **on purpose**: hero slideshow, "still one h1" (see Finding).
- 1 did not run: the phone speed (vitals) project only runs when every other test passes.

## Changes

| Test | Change |
|---|---|
| Info pages: delivery charge | Test DB (`hc_e2e`) FAQ answer restored to the shop wording with the test API's ₹599 / ₹99 (the catch-up migration `FreeDeliveryFaq` had made it "free on every order") |
| Home: hero words | Badge found with its ✦; the hero's only buttons are the two slideshow dots; photo found by its `<source>`; concern section by `#concerns` |
| Home: hero on a tablet, home photos fixed | Photo found by `picture:has(source[srcset*=hero-banner-desktop])`, checking `currentSrc` (the `<img>` holds the phone crop since 4 Dec) |
| Home: before and after | Scrolls the photo on screen before moving the pointer |
| Home: shop by concern | Counts the links in the concern list (the spotlight card has its own See More) |
| Home: best sellers | No badge check (tall columns without badges, owner's sample 23 Nov) |
| Home: customer favourites | Reduced motion, so the deck doesn't move on by itself between measurements |
| Phone: product rings | Rewritten for the New arrivals photo deck: Next button, then a swipe (retried while the photos settle) |
| Guide: Shop the look | Expects `shopLinks.toppers` instead of a fixed address |
| Product / SEO structured data | `ProductGroup` with one `Product` and `Offer` per option (SEO audit, 2 Dec) |

The phone test passed 3 times in a row on its own.

## Finding (shop code, not changed)

When the hero slideshow shows banner 2 (it moves on every 6 s), banner 1 is hidden from screen
readers, and with it the page's only **h1**. The hidden copy of the headline (`Headline
className="sr-only"`) is only rendered when banner 1 is switched off in the admin. Fix idea: always
one h1 outside the slides (screen readers), the visible words not a second heading. Needs a plan
and approval.

## Also found

- The local test DB falls behind when migrations are added; it was 13 behind. Migrate `hc_e2e`
  with each new migration (`DATABASE_NAME=hc_e2e npm run migration:run` in the API).
- A swipe in the first moment after page load or a button press is ignored while the photos
  settle (about a second); a real visitor isn't affected.
