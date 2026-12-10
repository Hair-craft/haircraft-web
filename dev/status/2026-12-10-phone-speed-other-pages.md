# Status: phone speed for the other pages (2026-12-10)

Plan: [2026-12-10-phone-speed-other-pages](../plan/2026-12-10-phone-speed-other-pages.md). Built, not deployed.

## Done

- **Merriweather italic no longer preloaded** (`layout.tsx`: its own `Merriweather({ style: "italic",
  preload: false, variable: "--font-body-italic" })`). It's used only by `.rich-text blockquote` and
  `.rich-text :is(p, li) :is(em, i)` (product descriptions, guides, info pages), which download it when
  they appear.
  - Finding: the home review cards' italic text is Belgrano (font-display), not Merriweather, so they
    were left unchanged (a first try that moved them to Merriweather italic was undone).
  - A scan of 17 pages found no other Merriweather italic text.
- **₹ from a 1.3 KB font** (`public/fonts/hc-rupee.woff2`, `@font-face "HC Rupee"`, `unicode-range:
  U+20B9`), first in the body and accent font lists (`globals.css`). Cut from Merriweather's
  latin-ext file (OFL; copyright and licence URL kept in the file's name table):
  ```
  python -m fontTools.subset <merriweather-latin-ext>.woff2 --unicodes=U+20B9 --flavor=woff2 \
    --layout-features='' --no-hinting --name-IDs='*' --name-languages='*' --output-file=hc-rupee.woff2
  ```
  Finding: Roboto Slab has no ₹ at all; its extended file (21 KB) was downloaded for nothing.

## Results (local builds, Pixel 5, same data before and after)

| Page | Fonts before | Fonts after |
|---|---|---|
| Product | 332 KB (6 files) | **141 KB** (4) |
| Listing, cart, guide | 259 KB (5) | **141 KB** (4) |
| Home | 282 KB (6) | **164 KB** (5) |

Screenshots before and after match pixel for pixel, except the moving top bar. ₹ in prices looks the same.

## Tests

- New `tests/e2e/fonts.spec.ts`: /shop, /cart and /faq download no italic or extended font file, and
  `hc-rupee.woff2` is served under 4 KB. Passes on the new build and fails on the old one.
- Unit 385/385, type check and lint clean.

## After deploy

Measure again with Lighthouse (mobile) on product, listing and cart, as in the plan.
