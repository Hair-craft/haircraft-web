# Plan: less JavaScript on every page (2026-12-10)

Owner, 2026-12-10: "go ahead with next step" (the watch item: product page close to its limits).

## What every page downloads (live, phone, read-only check)

- 13 of the shop's own scripts on product and shop pages (18 on home); no third-party scripts
  before consent. 12 are shared by every page; the product page adds one (34 kB raw).
- The big shared parts can't go: React (71 kB compressed) and Next's page navigation (44 kB).
- **Found:** a browser copy of Node's `Buffer` (about 18 kB raw, ~6 kB compressed) on **every page**.
  Cause: `src/lib/cart/rules.ts` is used by the bag drawer and bag page (browser code) and also
  holds the guest-cookie helpers `encodeGuestCart` / `decodeGuestCart`, which use `Buffer`
  (server only). The build adds `Buffer` for the browser because of them.
- **Found:** `src/components/home/product-ring.tsx` (the 3D ring replaced on 24 Nov) is no longer
  used anywhere, and the packages `three`, `@react-three/fiber`, `gsap` (and `@types/three`) are
  only used by it or not at all. They don't reach visitors (unused code isn't bundled) but slow
  installs and builds, and add to future security updates.

## Proposed work

1. Move `encodeGuestCart` / `decodeGuestCart` to a new server-only file
   (`src/lib/cart/guest-cookie.ts`, `import "server-only"`), update their imports and unit tests.
   Browser code no longer pulls in `Buffer`. Expected: about 6 kB less on every page (product
   189 → ~183, home 246 → ~240).
2. Delete `product-ring.tsx` and remove the four unused packages. No change for visitors.
3. Checks: unit tests, type check, lint, full browser run (247), the phone speed figures before and
   after, and that no page script contains the `Buffer` copy.
4. Deploy: storefront only, the usual script (it runs `npm ci`, which drops the packages).

No change to how anything looks or works. Risk: low (the guest bag cookie keeps the same format;
its tests cover reading and writing it).
