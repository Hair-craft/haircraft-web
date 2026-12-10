# Plan: phone speed for the other pages (2026-12-10)

Owner, 2026-12-10: "go ahead with phone speed for other pages". Follows
[2026-12-09-phone-speed](2026-12-09-phone-speed.md) (home page: AVIF pictures, deployed).

## Measured (live, Lighthouse mobile, 2 runs each)

| Page | Score | Main content shown | Server answer | Page | Fonts | Pictures | Scripts |
|---|---|---|---|---|---|---|---|
| Product (`/product/halo-extensions`) | 69 / 74 | 6.7 / 6.0 s | 1.5 s | 941 KB | **335 KB** | 348 KB | 191 KB |
| Listing (`/shop/wigs`) | 75 / 74 | 6.4 s | 0.55 s | 624 KB | **261 KB** | 104 KB | 185 KB |
| Cart | 87 / 84 | 3.6 / 4.1 s | 0.5 s | 542 KB | **261 KB** | 32 KB | 181 KB |

- No layout shift (CLS 0) and very little blocking script time (under 50 ms) anywhere.
- **Fonts are the biggest download on the listing and cart pages,** and the second biggest on
  the product page. All of them load before the pictures, competing with them on slow 4G.
- Pictures are already AVIF and right-sized; the product gallery already loads only the first
  photo up front.
- The server answer is the same everywhere once warm (0.8–1.1 s from India, measured with curl);
  the 1.5 s on the product page was a cold first visit. That part is server distance (Sydney),
  the decision already open from the home page plan; not part of this plan.

## What's wasted (checked in a phone browser on the live shop)

1. **Merriweather italic, 98 KB, on every page.** It's preloaded with the regular style, but
   none of these pages shows italic body text. Italic body text appears only in the home page
   review cards, and in product descriptions or guides when the writer used italics.
2. **The ₹ sign costs 21–94 KB extra.** Google splits each font into a basic file and an
   "extended" file, and ₹ is only in the extended one. So every page that shows a price
   downloads Roboto Slab extended (21 KB), which turns out not to contain ₹ at all, and product
   pages also download Merriweather extended (73 KB), just to draw that one sign.

Avoidable: **about 119 KB on listing and cart pages (46% of the fonts), about 190 KB on product
pages (57%).**

## Steps

1. **Italic only where it's used.** Load Merriweather italic as its own font, without
   preloading, and use it in exactly the places that show italic body text: the review cards
   on the home page, and italics or quotes in product descriptions, guides and info pages
   (`.rich-text`). Pages without italic text no longer download it; pages with it load it a
   moment later (the words show at once in the regular face, then switch).
2. **A tiny ₹ font (1.3 KB).** Cut the ₹ sign out of Merriweather's own font file (it's open
   licensed: OFL), serve it from the shop, and put it first in the body and price font lists,
   limited to the ₹ sign only. Phones then draw ₹ from the 1.3 KB file and skip both extended
   files. If a browser can't use it, it falls back to today's behaviour.
3. **Check the look.** Screenshot product, listing, cart, home (review cards) and a guide page
   on a phone, before and after, side by side. ₹ in prices will be Merriweather's ₹ everywhere
   (today it's Merriweather's ₹ on product pages, and may come from another font on listing
   pages). **You approve the screenshots before deploy.**
4. **Measure again** with the same Lighthouse runs, and check the font downloads per page.

## What doesn't change

Fonts' look (same three fonts, same weights), layout, pictures, tracking, consent, Cloudflare,
indexing, checkout.

## Expected

| Page | Fonts now | Fonts after |
|---|---|---|
| Listing, cart | 261 KB | about 142 KB |
| Product | 335 KB | about 145 KB |
| Home | 282 KB | about 184 KB (keeps italic for the review cards, loaded later) |

## Tests

Unit tests, type check, lint; a Playwright check that listing and cart pages download no italic
and no extended font files, and that the review cards still render italic.

## Docs after the work

`dev/status/2026-12-10-phone-speed-other-pages.md`, `dev/README.md` row; deploy only when asked.
