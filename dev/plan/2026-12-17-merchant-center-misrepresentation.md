# Merchant Center "Misrepresentation": audit and plan (2026-12-17)

Owner's brief: make the business identity, shipping, returns, privacy and terms accurate and consistent
across the shop, checkout, structured data and the Google feed. Nothing is published, deployed or changed in
Merchant Center without approval. No review request is submitted.

## 1. Audit: what the live site says and does today

Checked against the live shop, the live API settings (`GET /shop/policies`), the live feeds and the code.

| Area | Live today | Brief | Where it comes from |
|---|---|---|---|
| Legal name | "House of Jana Private Limited" (footer, contact, terms, privacy, Organization schema, llms.txt) | House of Jana Ventures Private Limited | `nextjs-haircraft/src/content/business.ts` (one place); invoices: business details in Admin → Invoices (database, not checked) |
| Brand | "HairCraft" (one word) everywhere, feed `brand` HairCraft | "Hair Craft" | `business.tradingName`; API feed `brand: 'HairCraft'` (catalog-feed.service.ts) |
| CIN | U32904WB2024PTC273691 shown | verify against documents | business.ts |
| GSTIN | not shown (null) | obtain from management | business.ts; invoices use the admin value |
| Delivery charge | ₹49 below ₹599, free from ₹599 (live API setting) | ₹79 below ₹599 | API env `SHIPPING_FEE` / `FREE_SHIPPING_THRESHOLD` on the server; pages, FAQ, bag, checkout, schema all read it |
| Threshold basis | goods **after** discount | confirm | `order-pricing.ts` `shippingFor()` |
| Delivery time | packed 1–2 working days + 3–7 in transit (≈4–9) | 5–8 business days total | `returns-rules.ts` (`dispatchWorkingDays`, `deliveryWorkingDays`); FAQ answer in the database |
| Cash on Delivery | **off** (live setting) | listed as a payment method | API env (COD enabled flag) |
| GST wording | Terms: "include GST (18%)"; footer: "inclusive of all GST" | "inclusive of applicable GST" | terms.ts, footer.tsx; API `gstRatePercent` 18 (invoices) |
| Returns | "No returns or refunds after delivery"; exchange only, defective/wrong and unused, within 4 days; photos "or an unboxing video" | remedies for defective/damaged/wrong/misdescribed items incl. refund; 4 days as a reporting guide, not a bar on statutory rights | returns.ts, returns-rules.ts, FAQ, shipping.ts, schema `refundType: ExchangeRefund` |
| Page label | "Exchange policy" | "Return, Refund, Exchange & Cancellation Policy" | pages.ts |
| Request form | exchange **requires** 3 photos + 1 video | video must not be the only mandatory evidence | request rules (API + shop), built today |
| Privacy: cookies | "We don't use advertising or tracking cookies" | **false**: Google Tag Manager and Meta Pixel load after consent | privacy.ts |
| Privacy: providers | Razorpay, couriers, **Cloudinary**, hosting | Cloudinary no longer used (AWS S3 + CloudFront); missing: Google (GTM/GA4), Meta (Pixel, Conversions API in test mode), Gmail/Google Workspace (email), AWS (hosting, database, files), Cloudflare | privacy.ts |
| Trackers live | after "Accept": GTM + Meta Pixel; analytics-only: GTM; Clarity not configured; Meta CAPI server-side in **test** mode | disclose accurately; don't switch anything on | layout snippets, `META_CAPI_MODE=test` |
| Grievance officer | section shown with email + phone, no name, "acknowledges within 48 hours" | not appointed: don't claim it; make configurable | business.ts `grievanceOfficer`, contact page, privacy, terms |
| Google Maps link | a Maps search result for "house of jana" (a hair-extension supplier listing) | Hair Craft's own Business Profile link | business.ts `mapUrl` |
| "100% human hair" | announcement bar, checkout, order pages, home | accessories are not all human hair | home/copy.ts, checkout/page.tsx, account/orders/page.tsx |
| About | no legal entity mentioned | brand owned by House of Jana Ventures Pvt Ltd | about.ts |
| Google feed | 14 items (8 groups); **no** shipping override (column empty); brand HairCraft; identifier_exists no | 76 products in Merchant Center | API feed; eligibility rules leave out options without their own photo etc. |
| Meta catalogue | 82 items | unchanged | not touched |
| Emails | **not sending** (SMTP login refused) | complaint acknowledgement + reference number must work | API mail settings; request numbers (HC-R-…) already work, acknowledgement email does not |

Already consistent: shipping charge and threshold come from one API setting used by pages, FAQ, bag, checkout,
Razorpay and structured data; the Cookie settings link works; payment logos match Razorpay methods (UPI,
cards, wallets); policy pages are public; the shop is noindex (owner's decision, 2026-12-05).

**Note on review readiness:** Google reviews a site it can index. The shop is `noindex, nofollow`
(owner's decision). Product pages can still be crawled for Shopping, but this is worth deciding before asking
for a review.

## 2. Decisions needed (blockers)

1. Delivery charge: change live checkout from ₹49 to ₹79 below ₹599? (server setting change)
2. Delivery time: 5–8 business days; handling 1–2 + transit 4–6? Order cut-off time?
3. Cash on Delivery: switch on (with max order value?), or keep online-only and say so everywhere?
4. Free-delivery threshold after discounts (as now) or before?
5. Brand spelling "Hair Craft" (two words) on the site and in the feed `brand`? (Feed IDs unchanged.)
6. CIN check against the certificate; GSTIN to publish (or keep hidden).
7. Returns: pickup arranged by us (courier reverse pickup) or customer ships back with reimbursement?
   Refund timeline after inspection (e.g. 5–7 working days)? COD refunds: UPI/bank transfer?
   Do hygiene restrictions apply to accessories (clips, scrunchies)?
8. Request form: keep video optional for exchange claims (photos required, video welcome)?
9. Grievance officer: name, designation, email, phone, or keep "Customer support" wording until appointed.
10. Hair Craft Google Business Profile link (to replace the Maps search link).
11. Relationship with Jana Wigs & Extensions: mention or leave out.
12. Legal review of returns, privacy and terms before publishing.
13. Email app password (already pending): needed for request acknowledgements.

## 3. Work plan (after decisions)

Phase 1, storefront content (one central source kept: business.ts, returns-rules.ts, API shop settings):
business.ts (legal name, brand, officer config with "not yet appointed" handling), shipping.ts, returns.ts
(+ label/title "Return, Refund, Exchange & Cancellation Policy", same URL), faq.ts + database FAQ answers,
contact page, about.ts, privacy.ts (tracker and provider inventory, consent, Consent Mode signals, retention,
rights), terms.ts, footer, "100% human hair" wording, structured data (`refundType`, return fees, delivery days).
Before/after text for all seven pages in `dev/status`.

Phase 2, API: feed `brand` (if renamed); FAQ default text; request rule for exchange evidence (if changed);
`SHIPPING_FEE` / COD settings on the server (deploy script, owner runs it).

Phase 3, checks: unit tests, type checks, builds; checkout totals ₹199/499/598/599/600/3,000 with and without
a coupon on the test API; feed and eligibility report (14 vs 82 vs 76 reconciliation); structured data check.

Phase 4, Merchant Center checklist for the owner (shipping ₹79 / ₹599 / 5–8 days, return policy, business
details). No settings changed by us; no review requested.

## 4. Owner's decisions (2026-12-17)

- Delivery charge **₹79** below ₹599 (live setting changes from ₹49; deployed only with approval).
- Delivery time **5–8 business days**: packing 1–2 + courier 4–6.
- Cash on Delivery **stays off**: policies say online payment only.
- Defective, damaged or wrong items: **we arrange free pickup**; refund within **5–7 working days after
  inspection**; COD orders (if any in future) refunded by UPI or bank transfer.

Defaults used until the owner says otherwise (listed for review): brand "Hair Craft" (from the brief);
threshold after discounts (as now); GSTIN hidden until given; no grievance officer claimed (complaints go to
customer support, officer marked as pending); Jana Wigs & Extensions not mentioned; Maps link kept but
flagged; request form keeps today's "3 photos + 1 video" rule, flagged against the brief.
