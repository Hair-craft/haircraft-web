# Plan: Size & fit guides on topper and wig pages, and on the FAQ page (2026-12-29)

Owner request, 29 Dec: add the two guide images the owner supplied.
- On every **topper** product page: a collapsible section like Description, placed **above** it.
- The same on every **wig** product page.
- Both guides on the **FAQ page** (`/faq`, not the home page).

## The images

| Image | Shows | Goes on |
|---|---|---|
| `Smiling woman with relaxed crossed arms.png` (1536×1024, 1.9 MB) | "Size & Fit: How to Choose Topper Coverage?": Minimal, Parting, Crown and Wide coverage | Topper pages |
| `Centered wig measurement guide.png` (1536×1024, 1.4 MB) | "How to Measure Your Head for a Wig": 6 measurements, typical cap sizes (Petite / Average / Large), before-you-start tips | Wig pages |

- **Size and format.** Both are converted to WebP, about 100–200 KB each instead of 1.4–1.9 MB, so pages stay fast on phones. They are saved in `public/images/guides/` as `topper-coverage-guide.webp` and `wig-measurement-guide.webp`. They are loaded only when the section is opened.
- **Text.** Each image gets alt text that spells out what it says (the four coverage types; the six measurements and the size table). People using screen readers, and search engines, get the same information as the picture. The image opens full size on tap, so the small text can be read on a phone.

## Product pages

- **New section: "Size & fit"**, in the same open/close style as Description and Details, placed **above Description**.
- **Starts closed.** Description stays the one that starts open, so the product text isn't pushed down by a large picture. *(Say if you would rather have Size & fit open.)*
- **Which products get which guide:** decided by the product's category **name**, not its slug.
  - **Topper guide:** any category named "…Topper…". Today that is Topper, Butterfly Hair Topper, Silk Base Hair Topper and Hairline Topper. The live topper category's slug is `topper-slug`, so a slug rule would miss it.
  - **Wig guide:** any category named "…Wig…", e.g. Wigs and Silk Base Wig. Accessories such as wig caps and the wig grip band are excluded, using the existing accessory rule.
  - **Everything else** (clip-ons, styling, accessories): no section, so nothing changes.
  - New topper or wig categories added later pick it up automatically.

## FAQ page (`/faq`)

- **New block "Size & fit guides"** after the questions, with two items in the same open/close style as the questions:
  - "How do I choose the right topper coverage?" → topper image;
  - "How do I measure my head for a wig?" → wig image.
- **Link at the top:** a "Size & fit" chip is added to the row of links, so the block can be reached in one tap.
- **Search engines:** the FAQ questions edited in the admin, and their search-engine FAQ data, are unchanged. The two guides are pictures, so they are not added to that data.

## What doesn't change

- API, admin and the database: none are touched. This is shop only, branch `dev-esha`.
- Product text, prices, options, tracking, SEO titles and canonical addresses, noindex.
- The home page.

## Testing

- Unit tests:
  - which guide each category gets: topper names, wig names, wig caps or grip (none), clip-ons (none), a product in both;
  - the section's order, above Description;
  - the FAQ block's presence.
- Lint, prettier, a build with `NEXT_DIST_DIR=.next-e2e`.
- A local look on desktop and phone at one topper, one wig, one clip-on and `/faq`. Screenshots in the status note.
- `dev/status` and `dev/testing` notes afterwards.

## Deploy

Only after approval: commit to `dev-esha`, push, then `store-release.sh` (the owner runs it).
