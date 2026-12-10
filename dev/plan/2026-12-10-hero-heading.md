# Plan: the home page keeps its main heading on every banner (2026-12-10)

Owner, 2026-12-10: "go ahead with heading fix plan". Found by the browser test catch-up.

## Problem

The home page has one main heading (h1), "Fuller Hair, A More Confident You", on banner 1
(the stylist). The slideshow moves to banner 2 (toppers) every 6 s; the banner not showing is
hidden from screen readers (`aria-hidden`, `invisible`), and with banner 1 goes the page's h1.
A screen reader user arriving while banner 2 shows (or jumping by headings) finds no main
heading. The hidden copy of the headline (`<Headline className="sr-only">`) only exists when
banner 1 is switched off in the admin. Sighted visitors see no difference.

## Proposed fix (recommended)

- `HeroSlides` gets an optional `heading` (the same `Headline`, already built on the server with
  the staff's words) and the position of the slide that shows it.
- While another banner shows, `HeroSlides` renders that heading as screen-reader-only text
  (`sr-only`); while banner 1 shows, it doesn't (banner 1's own visible h1 is the one). So there's
  **always exactly one h1**, and the visible one stays a real heading in the page's HTML (best
  for Google, and what Lighthouse saw this morning).
- No change to how anything looks or moves, to the pictures or to the admin. Banner 1 switched
  off works as today (the hidden copy).

Alternative (not recommended): always a hidden h1 and the visible words as plain text. Simpler,
but the visible headline would no longer be the heading search engines see first.

## Tests

- The existing slideshow test ("still one h1" after choosing banner 2) passes; add: the h1's text
  is the headline, and going back to banner 1 still gives one h1.
- Unit: none needed (no new logic beyond showing or not).
- Full browser run: expect **247 of 247** (the phone speed project then runs too), Lighthouse
  accessibility on the home page stays 100 (checked on banner 1 and banner 2).

## Deploy

Storefront only (`dev-esha`), the usual script; nothing on the API or the admin. Risk: low (one
extra hidden element while banner 2 shows).
