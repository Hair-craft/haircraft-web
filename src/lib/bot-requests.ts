/**
 * Fake server-action requests (owner, 2026-12-10): scanners probing for the React Server
 * Components flaw of December 2025 send a made-up `Next-Action` id (`x`, `0`, `r2s`…). Next.js
 * refuses them, but with a 500 and an error log line each time, which hid real errors.
 *
 * A real id is always 42 hexadecimal characters (`SERVER_REFERENCE_ID_LENGTH` in
 * `next/dist/shared/lib/server-reference-info.js`), so anything else can be turned away with a
 * 400 before it reaches the page. A well-formed but unknown id (an old tab after a deploy) is
 * left to Next.js: that can be a real visitor.
 */
export const NEXT_ACTION_HEADER = "next-action";

const ACTION_ID = /^[0-9a-f]{42}$/i;

/** True when the request claims to be a server action but its id can't be a real one. */
export function isMalformedActionRequest(actionHeader: string | null): boolean {
  return actionHeader !== null && !ACTION_ID.test(actionHeader);
}
