# Status: accessibility check (2026-12-10)

Owner, 2026-12-10: "go ahead with next step" (from the list: accessibility check). Read-only audit of
the live shop, then one small fix (not deployed).

## Audit (live, mobile)

**Lighthouse accessibility (axe-core rules):** 100/100 on all 8 pages checked: home, product
(`/product/halo-extensions`), listing (`/shop/wigs`), cart, FAQ, guide, sign-in, contact.

**Keyboard (desktop, Tab through each page):**
- A "Skip to content" link comes first on every page.
- 87 stops on home, product, cart and sign-in: every one has a visible focus ring and a name
  (0 without), and none is off-screen.

**Zoom (320 px wide, the same as 400% zoom):** home, product, listing and checkout address need no
sideways scrolling. The only wider elements are decorative background shapes, which are clipped.

**One finding (not scored):** home review cards: the button shows "Read review ↻" but its
screen-reader name was "Read Esha's review of …". Voice control users saying "click Read review"
couldn't reach it (WCAG 2.5.3, label in name).

## Fix

`src/components/home/review-tilt-cards.tsx`: the name is now `Read review by <name> of <product>`,
starting with the button's visible words.

## Tests

Unit 396/396, type check and lint clean. After deploy: Lighthouse on home, expecting no
`label-content-name-mismatch`.

## Not covered by automatic checks (worth a person's test before launch)

A real screen reader pass (TalkBack on Android, VoiceOver on iPhone) through product → bag →
checkout, and the Razorpay payment window, which is Razorpay's page, not ours.
