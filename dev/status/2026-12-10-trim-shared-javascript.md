# Status: less JavaScript on every page (2026-12-10)

Owner, 2026-12-10: "go ahead" on [the plan](../plan/2026-12-10-trim-shared-javascript.md).
Built, not committed or deployed.

## Changes

- `src/lib/cart/guest-cookie.ts` (new, server only): `encodeGuestCart` / `decodeGuestCart` moved out
  of `cart/rules.ts` (browser code imports `rules.ts`); `cart/server.ts` and `tests/unit/cart.test.ts`
  import them from there. Cookie format unchanged.
- `src/lib/session/cookie-names.ts` (new): the four session cookie names. `cookies.ts` re-exports
  them; the account menu (browser, in the header) imports from `cookie-names.ts` instead of
  `cookies.ts`. **Second source found during the work**: after the first move the Buffer copy was
  still there, brought in by this import.
- Removed: `src/components/home/product-ring.tsx` (unused since 24 Nov) and the packages `three`,
  `@react-three/fiber`, `gsap`, `@types/three` (no imports anywhere).

## Result

- Built page scripts containing the Buffer copy: **0** (before: 1, shared by every page).
- JavaScript per page (compressed, phone test): home 246 → **237 kB**, product 189 → **181 kB**,
  shop/category/search 182 → **174 kB**, FAQ 177 → **169 kB**. All under the original 7 Oct budgets
  again (240 / 185).
- Unit 401/401; type check and lint clean. Full browser run: 245 passed; the one failure was the
  computer sleeping during a sign-in test (43.5 min on a 30 s test; system wake event at 14:29); that
  file re-run alone: 10/10.
- Phone speed project (re-run alone): LCP and CLS within budget everywhere; JavaScript within budget.
  **Product TBT 714 ms against its 650 ms guard** (simulated slow phone). Today's runs: 570, 648,
  704, 714; the last two on this busy computer (dev servers running, after sleep). Not caused by
  this change (less JavaScript, same work). To confirm on the live site after deploy (Lighthouse,
  three runs), before deciding anything about the guard.
