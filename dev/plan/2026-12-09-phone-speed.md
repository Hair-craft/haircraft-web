# Plan: home page speed on phones (2026-12-09)

Owner, 2026-12-09: "go ahead with phone speed" (today's list item 9).

## Measured (live shop.haircraft.in, Lighthouse 12.8 mobile: Moto G class phone, slow 4G; 3 runs)

| Run | Score | First paint | Largest paint (LCP) | Blocking (TBT) | Layout shift | Server answer | Page weight |
|---|---|---|---|---|---|---|---|
| 1 | 64 | 2.2 s | 9.7 s | 54 ms | 0.004 | 1655 ms | 1302 KB |
| 2 | 60 | 1.4 s | 4.4 s | 1063 ms | 0.004 | 530 ms | 1256 KB |
| 3 | 71 | 2.6 s | 7.0 s | 60 ms | 0.004 | 554 ms | 1246 KB |

On 2026-12-04 the same test gave 78–83; the page has since grown (site images, concern
spotlight, more products) and the shop now goes through Cloudflare (not caching pages).

Where the 1.25 MB goes: images 651 KB (29), **fonts 284 KB (6 files)**, scripts 246 KB (18).

- **Largest paint is the phone hero banner** (`hero-banner-phone.webp`, w=750, **quality 90**,
  65 KB). Its time: server answer ~1.15 s + download ~0.95 s + render 0.38 s.
- **Fonts:** Roboto Slab and Merriweather are loaded as full variable fonts (all weights, ~96–99
  KB each, preloaded before the banner), Merriweather also in italic; Belgrano and the hero's
  Cormorant italic come on top. The site uses 4 weights (medium, semibold, bold, normal).
- **Images bigger than shown:** concern spotlight thumbnails shown at 105×140 are fetched at 640
  wide (~41 KB wasted each); product cards fetched at 640 wide where narrower is enough
  (~20–45 KB each). Lighthouse estimates ~350 KB to save.
- **Server answer 0.5–1.7 s:** the server is in Sydney; Cloudflare passes every page through.
  This is the largest single delay for Indian visitors and varies a lot.
- Scripts: small (~50 KB unused); one run had 1 s of blocking from page start-up (not repeatable).
- Layout shift is fine (0.004).

## Proposed steps (shop only, `dev-esha`; no API change)

1. **Fonts (~150 KB less, earlier first paint).** Load only the weights used (Roboto Slab and
   Merriweather 400/700, with 500/600 mapped by the fonts' own static files if needed — to be
   checked against the pages so no heading changes look), Merriweather italic without preload,
   `display: swap` kept. Visual check of home, product, listing and checkout before/after.
2. **Hero banner quality 90 → 80** (phone and desktop crops; ~25–30% smaller, visually
   compared side by side before deciding; the owner signs off on the look).
3. **Right-sized images:** correct `sizes` for concern spotlight thumbnails and home product
   cards so phones fetch 256–384 px wide copies instead of 640.
4. **Second hero slide and below-the-fold images** stay lazy (already); check nothing above the
   fold is lazy and nothing below is preloaded.
5. Measure again (same 3 runs, same settings) and report before/after.

Expected: page weight ~1.25 MB → ~0.8–0.9 MB; LCP 1–2 s faster on slow 4G; score into the 70s–80s.
The server distance remains.

## Needs the owner's decision (not in this plan)

- **Server answer time (biggest remaining delay):** options are a server in Mumbai
  (ap-south-1) or letting Cloudflare cache public pages. Both were held back by standing rules
  (no AWS migration, no HTML caching) — only on explicit approval.

## Tests

Storefront unit tests; Playwright visual check of home/listing/product on phone and desktop;
Lighthouse 3 runs before/after; tracking/consent unchanged.
