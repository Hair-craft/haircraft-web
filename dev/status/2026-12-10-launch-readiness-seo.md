# Status: launch readiness review for search (2026-12-10)

Owner, 2026-12-10: "go ahead with next step". Read-only review of how the live shop will look to
Google once indexing is switched on (it stays `noindex` until the owner decides). No changes made.

## Sitemap pages (68)

- All on `shop.haircraft.in`: home, 22 shop listings, 27 products, 6 guides, 5 concern pages and
  7 info pages. All answer 200.
- **63 of 68 fully ready:** title and description present and within length, canonical matches
  the address, exactly one h1, structured data valid, every image has alt text.
- **No duplicate titles or descriptions.**
- `robots.txt` allows everything; hiding is done by the `noindex, nofollow` tag (as decided 5 Dec).

### Five small text issues

| Page | Issue | Who fixes it |
|---|---|---|
| `/concern/hair-line-thining` | **Spelling: "Thining"** (title and address); description is only "Hair Line Thining?" (no description entered) | Admin → Concerns: rename to "Hairline Thinning", add a one- or two-sentence description. Changing the address is safe now, while the shop is hidden |
| `/guides/wedding-hair-length-and-volume` | Description 185 characters (Google shows about 155) | Code (guide text) |
| `/guides/hair-toppers-for-thinning-hair` | Description 175 characters | Code (guide text) |
| `/guides` | Title 68 characters | Code |
| `/terms` | Description 61 characters (short) | Code |

## Product data for Google

`ProductGroup` with one variant per size or colour: price, INR, stock, condition, variant address,
image and delivery details. Delivery cost follows the shop's rule: ₹0 from ₹599 (e.g. Halo
extensions) and **₹49 below ₹599** (wig cap, extension comb), matching the ₹49 change of 9 Dec.

## Google Merchant Center: please check (not changed)

The Google Shopping feed sends no delivery cost (`GOOGLE_FEED_SHIPPING=off` since 3 Dec), so
Merchant Center's own shipping setting applies. Since 9 Dec the shop charges **₹49 below ₹599**.
If Merchant Center still says free delivery for everything, the 4 feed items under ₹599 (extension
comb ₹399, wig caps ₹199 ×3) won't match the shop, which Google can flag. Owner:
Merchant Center → Settings → Shipping and returns: ₹49 for orders under ₹599, free from ₹599.

## Text fixes (built, not deployed)

- Guides get an optional `searchDescription` (`content/guides/types.ts`), used for the search and
  share description when the summary is longer than Google shows; the page and cards keep the full
  summary. Set for the toppers guide (145 characters) and the wedding guide (142).
- `/guides` title: "Hair Guides: Choosing and Caring for Human Hair" (59 with " | HairCraft").
- `/terms` description: 136 characters, naming the main sections.
- New unit test: every guide's search description is 70–160 characters. Unit 401/401, type check
  and lint clean.
- The concern page spelling and description are admin content (not code): still for staff.
