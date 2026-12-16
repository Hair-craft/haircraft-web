# Status: forward common policy and sign-in addresses (2026-12-16)

Owner, 2026-12-16: "Add redirects for common policy and login URLs." See [the plan](../plan/2026-12-16-policy-and-login-redirects.md).
Deployed 2026-12-16 (`30e0d9e`, `deployment/deploy-2026-12-16.sh`): all 7 sample addresses answer 308 to the real page on shop.haircraft.in; error log empty, noindex and tracking unchanged. Rollback commit `ab6ee63`.

- `src/lib/seo/legacy-redirects.ts`: 25 guessed addresses → 8 real pages, all permanent (308).
- `next.config.ts`: `redirects: async () => legacyRedirects`.
- `tests/unit/legacy-redirects.test.ts`: the 4 addresses found broken on the live site are
  forwarded; every destination is a real page, no source hides a real page, no chains.
- Checks: unit tests 404/404 pass; `tsc` and eslint clean; test build (`.next-e2e`) on port 3555:
  `/privacy-policy` → `/privacy`, `/shipping-policy` → `/shipping`, `/refund-policy` → `/returns`,
  `/login?next=%2Fcart` → `/sign-in?next=%2Fcart`, `/terms-and-conditions` → `/terms`,
  `/signup` → `/register`, `/contact-us` → `/contact` (all 308).

## QC after deploy

Open `https://shop.haircraft.in/privacy-policy`, `/refund-policy` and `/login`: each lands on the
real page.
