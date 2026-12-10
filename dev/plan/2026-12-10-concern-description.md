# Plan: concern pages with many categories keep a useful Google description (2026-12-10)

Owner, 2026-12-10: "go ahead with next step" (the "Hair Line Thining" concern from the launch
readiness review).

## Problem

`concernDescription()` (`src/lib/seo/titles.ts`) builds "<Title>? <line>. Shop <every category> in
100% human hair. <delivery promise>" and, when that is over 160 characters, drops the whole
"Shop …" sentence. A concern with many categories (Hair Line Thining: 7) is left with just
"<Title>?" (18 characters). Staff are fixing the title and adding a short line
(`deployment/guides/concern-hairline-thinning.md`), but with 7 categories the description would
still lose its "Shop …" part.

## Fix

When every category doesn't fit, list as many as fit (in the admin's order) followed by "and more",
before giving up the sentence: for example "Hairline Thinning? Fill in a thinning or receding
hairline. Shop butterfly hair topper and more in 100% human hair. Free delivery across India over
₹599." (153 characters). Concerns whose full list fits are unchanged.

- Unit tests: a long list is shortened with "and more" and stays within 160; a short list unchanged.
- Deploy: storefront only. No change to how pages look.
