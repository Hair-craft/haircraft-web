# Status: home page speed on phones (2026-12-09)

Plan: [2026-12-09-phone-speed](../plan/2026-12-09-phone-speed.md).

## Done (not deployed)

- **AVIF pictures** (`next.config.ts` `images.formats: ["image/avif", "image/webp"]`): every
  picture through next/image is served as AVIF to browsers that take it (all current phones),
  WebP otherwise. Next maps quality to AVIF at the same look (q75 → AVIF 47, q80 → 50).
- **Banners at quality 80** (was 90; `hero.tsx`, `qualities: [75, 80]`).
- Compared side by side at 100% (hair detail): no visible difference.
  - phone banner 750 px: WebP q90 64 KB → AVIF 23 KB; product photo 640 px: WebP 39 KB → AVIF 24 KB.
  - Measured on a Pixel 5 (local build): phone banner 121 KB → 46 KB.

## Tried and dropped

- **Fewer font weights:** this Next.js can't load a weight range of a variable font, and
  separate weight files saved only 12 KB on the home page (Roboto Slab) while other pages would
  load one file per weight. Merriweather (regular 95 KB, italic 98 KB) is the same size either
  way. Fonts unchanged.
- **Smaller picture widths:** allowing for the phone's pixel density (1.75–2.75), the widths
  already fetched (640) fit the cards; Lighthouse's "too big" figures ignore density.

## After deploy

- The first visit to each picture size is encoded on the server (AVIF takes ~50% longer, once);
  the deploy warms the home page.
- Measure again with Lighthouse (3 runs, mobile) and compare with the plan's table.

## Tests

Storefront unit 385/385 (robots test path updated to q=80); type check and lint clean.

## Deployed 2026-12-09 (`deploy-2026-12-09c.sh`, store `ebfa422` → `fb50eae`)

262 picture sizes warmed in 134 s. Phone banner w=750: AVIF 23.4 KB (WebP-only browsers 39.8 KB).

Lighthouse mobile, live, 3 runs each:

| | Score | LCP | Server answer | Page | Images |
|---|---|---|---|---|---|
| Before | 64 / 60 / 71 | 9.7 / 4.4 / 7.0 s | 1655 / 530 / 554 ms | 1302 / 1256 / 1246 KB | 689 / 651 / 633 KB |
| After | 73 / 59 / 74 | 6.3 / 10.7 / 6.7 s | 1438 / 1443 / 599 ms | 994 / 1028 / 970 KB | 381 / 362 / 357 KB |

Images −45%, page −22%. Scores swing with the server's answer time (0.6–1.4 s from Sydney via
Cloudflare), which now dominates.
