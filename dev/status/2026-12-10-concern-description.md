# Status: concern pages with many categories keep a useful Google description (2026-12-10)

Owner, 2026-12-10: "go ahead with the code fix" on [the plan](../plan/2026-12-10-concern-description.md).
Built, not committed or deployed.

- `concernDescription()` (`src/lib/seo/titles.ts`): tries every category, then fewer followed by
  "and more", each first with the delivery promise and then without; only then the title alone.
- Live concerns, worked out with today's data (₹49 / ₹599):
  - Hair Line Thining (7 categories): 18 → **151** characters: "Hair Line Thining? Shop butterfly
    hair topper, frontline hair patch, side hair patch and more in 100% human hair. Free delivery
    across India over ₹599."
  - Scanty scalp, Less Volume (and the others): unchanged.
- Unit 402/402 (new test: 7 categories with a short line → "and more", within 160; a short list
  unchanged). Type check and lint clean. Browser tests covering concern pages (home): 19/19.
- Staff still fix the title, short line and address in the admin
  (`deployment/guides/concern-hairline-thinning.md`).
