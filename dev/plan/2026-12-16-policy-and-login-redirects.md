# Plan: forward common policy and sign-in addresses (2026-12-16)

Owner, 2026-12-16: "Add redirects for common policy and login URLs." (From the 16 Dec site check.)

## Problem

The site check found that addresses people, payment gateways and Merchant Center often guess or
type show "page not found" (404): `/privacy-policy`, `/shipping-policy`, `/refund-policy`, `/login`.
The real pages are `/privacy`, `/shipping`, `/returns`, `/terms`, `/sign-in`, `/register`,
`/contact`, `/about`.

## Fix

A list of permanent redirects (308) in `next.config.ts`, kept in its own file
`src/lib/seo/legacy-redirects.ts` (no `@/` imports, so `next.config.ts` can load it) and
unit-tested:

| From | To |
|---|---|
| `/privacy-policy`, `/privacy-notice` | `/privacy` |
| `/shipping-policy`, `/delivery`, `/delivery-policy`, `/shipping-and-delivery` | `/shipping` |
| `/refund-policy`, `/refunds`, `/return-policy`, `/returns-policy`, `/exchange-policy`, `/cancellation-policy`, `/returns-and-refunds` | `/returns` |
| `/terms-and-conditions`, `/terms-of-service`, `/terms-of-use`, `/tos` | `/terms` |
| `/login`, `/signin`, `/log-in` | `/sign-in` |
| `/signup`, `/sign-up` | `/register` |
| `/contact-us` | `/contact` |
| `/about-us` | `/about` |

- Query strings are kept (Next does this), so `/login?next=/cart` lands on `/sign-in?next=/cart`.
- Redirects run before pages, so they can't clash with a real page; a test checks that no source
  is an existing route and no destination is itself redirected (no loops).
- The shop stays noindex; nothing else changes. Deploy: storefront only.
