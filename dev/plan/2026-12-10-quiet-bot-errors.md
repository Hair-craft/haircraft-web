# Plan: answer fake bot requests without a server error (2026-12-10)

Owner, 2026-12-10: "yes" (filter the bot noise out of the server errors). Evidence:
`deployment/check-errors-2026-12-10.sh` (read-only, run by the owner).

## What the errors are

| Group | Count | What | Still happening? |
|---|---|---|---|
| **Bot probes** | ~1,050 shop log lines; most 5xx since 7 Dec (22 on 7 Dec, 15 on 9 Dec) | Scanners (one says "Palo Alto Networks … scans", plus curl and fake browsers) send a made-up Next.js "server action" id (`x`, `0`, `r2s`, …) to `/`, probing for the React Server Components flaw of December 2025. Next.js refuses it (this version is patched) but answers **500** and writes an error | **Yes** |
| Old coming-soon bug | 151 | `Failed to proxy https://localhost:3000/coming-soon` (500s on 5–6 Dec: 65 and 64) | No, fixed 5 Dec (redirect instead of rewrite) |
| Old API settings incident | 113 | API crash loop on 6 Nov (email password) | No, fixed 6 Nov |
| Restarts and deploys | 15 | `ECONNREFUSED :4000` and single 502s while the API or shop restarted | Only during deploys (seconds) |

- Restarts: the shop's 88 restarts match the deploys; there were **no out-of-memory restarts and
  no kernel memory kills**. The API's 113 crashes are all the 6 Nov incident.
- The error log files are never emptied (279 KB), so the old, fixed errors still fill every check.

## Fix

1. **Refuse malformed action ids early** (`src/proxy.ts`). A real Next.js server action id is
   always 42 hexadecimal characters (`SERVER_REFERENCE_ID_LENGTH = 42` in
   `next/dist/shared/lib/server-reference-info.js`). A request whose `Next-Action` header is
   anything else gets **400 Bad Request** straight away, without reaching the page code: no
   500, no error log line.
   - Real visitors always send a 42-character id, so they're never affected.
   - An old browser tab sending a well-formed but outdated id (after a deploy) is left to
     Next.js as today, since that can be a real person.
2. **Start the error logs fresh.** Move the current shop and API error logs into an archive
   folder on the server (kept, not deleted), so from now on the checks show only new errors.
3. **Health check:** the 5xx count leaves out the 400s by nature; add a line "bot probes
   refused (400)" so they stay visible as a number, not as errors.

## Tests

- Unit tests for the proxy rule: malformed ids (`x`, `0`, `"x"`, 41 or 43 characters, non-hex)
  → 400; a 42-character hex id → passes through; requests without the header → unchanged.
- Locally, a real server action (for example adding to the wishlist, or the review form) still
  works.
- After deploy: `curl -X POST -H 'Next-Action: x' https://shop.haircraft.in/` → 400; the shop log
  shows no new error.

## What doesn't change

Pages, checkout, tracking, consent, Cloudflare, indexing. No Cloudflare rules or paid features.

## Docs after the work

`dev/status/2026-12-10-quiet-bot-errors.md`, `dev/README.md` row, `DEPLOYMENT-PIPELINE.md` line.
