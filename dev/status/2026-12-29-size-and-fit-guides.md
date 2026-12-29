# Status: Size & fit guides (2026-12-29)

Plan: [plan/2026-12-29-size-and-fit-guides.md](../plan/2026-12-29-size-and-fit-guides.md). Approved by the owner with "keep it closed". **Built and tested locally; not committed or deployed.**

## Built

| Part | File |
|---|---|
| The two pictures as WebP: 1536×1024, 113 KB and 123 KB (were 1.9 MB and 1.4 MB PNG) | `public/images/guides/topper-coverage-guide.webp`, `wig-measurement-guide.webp` |
| Which guide each product gets, from category names; the alt text | `src/lib/product/size-guide.ts` |
| The picture: lazy, quality 80, opens full size on tap | `src/components/product-page/size-guide-figure.tsx` |
| "Size & fit" section above Description. It starts **closed**; Description still starts open (`closed` flag on `InfoSections`). | `src/components/product-page/product-view.tsx` |
| FAQ: "Size & fit" block after the questions, plus a "Size & fit" chip in the top row | `src/components/info/size-guides.tsx`, `faq-list.tsx` (`more` prop), `src/app/(shop)/faq/page.tsx` |
| Tests (9) | `tests/unit/size-guides.test.ts` |

## Deviations

- The section also appears in the home page's **quick view**, which uses the same product view. The home page itself is unchanged.

## Verification

- **Checks:** vitest **454/454** (56 files); eslint and prettier clean on the changed files; `tsc` clean apart from the owner's `.next/dev` files.
- **Build:** done in the test copy `nextjs-haircraft-seo-check`. In the main folder, the build's type check trips over the running dev server's `.next/dev` files.
- **Live data, read only** (test copy on 127.0.0.1:3102, live API, no tracking settings):

| Product | Category | Guide |
|---|---|---|
| square-hair-topper | Butterfly Hair Topper | topper ✔ |
| receding-hairline-topper | Hairline Topper | topper ✔ |
| silk-base-wig | Silk Base Wig | wig ✔ |
| wig-grip-band | Hair Styling Tools | none ✔ |
| halo-extensions | Hair Volumizer | none ✔ |

- **Section order:** Size & fit is closed and comes before Description, which is open.
- **FAQ:** the chip row reads "…, Choosing and caring for your hair, Size & fit". The block holds 2 items, both closed.
- **Image delivery:** the image server sends AVIF, 35 KB for the wig guide at 828 px.
- **Screenshots:** `status/screenshots-2026-12-29-size-guides/`.
- **Clean-up:** the test copy was restored afterwards (settings and files back to 6219bad), and the server on 3102 was stopped.

## Update (29 Dec, later): new topper picture

The owner supplied a new design of the topper coverage guide (same content, green headings): `public/images/guides/topper-coverage-guide-v2.webp`, 107 KB. The old file was removed. The new name makes browsers and the image cache fetch it fresh. The alt text is unchanged because the words are the same. The FAQ page uses the same picture, so it shows the new one too. Size guide tests 9/9.

## Update (29 Dec, later): FAQ pictures shown in full

Owner: on `/faq` the two guides should not open and close. They now show in full, one under the other, under the "Size & fit" heading (`src/components/info/size-guides.tsx`). Each picture has its own title, so its heading (the question) is for screen readers only. The product pages are unchanged: Size & fit stays closed above Description. Tests 10/10; built and checked in the test copy (screenshot `faq-size-and-fit-shown-in-full.jpg`).

## Update (29 Dec, later): Size & fit first on the FAQ page

Owner: the Size & fit section goes above "Ordering and payment". `FaqList` now takes a `lead` section, linked first in the row and shown after the row, before the first group. The size guides are passed in as that section. Order now: Size & fit, Ordering and payment, Delivery, Cancellations and exchanges, Choosing and caring for your hair (checked on the test copy). Screenshot `faq-size-and-fit-first.jpg`. Tests 34/34 (size guides and info pages).
