# Status: answer fake bot requests without a server error (2026-12-10)

Plan: [2026-12-10-quiet-bot-errors](../plan/2026-12-10-quiet-bot-errors.md). Built, not deployed.

## Done

- `src/lib/bot-requests.ts`: `isMalformedActionRequest(header)`: true when a `Next-Action` header is
  present but isn't 42 hexadecimal characters (Next.js's `SERVER_REFERENCE_ID_LENGTH`).
- `src/proxy.ts`: such requests get **400** first thing, before the gate, the session and the page.
- Deployment scripts: the health check counts "bot probes refused (400)" per day; the error check's
  address count fixed.
- Still to do at deploy: move the old shop and API error logs into an archive folder on the server.

## Checked locally (production build)

| Request | Before | After |
|---|---|---|
| `POST /` with `Next-Action: x`, `0`, `r2s`, `"x"` | 500 + error log line | **400**, no log line |
| `GET /` with `Next-Action: x` | 500 | **400** |
| `POST /` with a well-formed unknown id (42 × `a`) | Next.js | Next.js, unchanged (409 + one log line: may be an old tab) |
| `GET /` | 200 | 200 |
| Add to bag (real server action, 42-character id) | 200 | **200**, item in the bag |

## Tests

New `tests/unit/bot-requests.test.ts` (11). Unit 396/396, type check and lint clean.
