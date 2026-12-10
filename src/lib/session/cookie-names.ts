/**
 * The session cookies' names, on their own so browser code (the account menu reads the flash
 * note) doesn't pull in `cookies.ts`, whose helpers use Node's Buffer (2026-12-10).
 */
export const ACCESS_COOKIE = "hc_at";
export const REFRESH_COOKIE = "hc_rt";
/** First name and email for the header. Display only: never trusted for access. */
export const WHO_COOKIE = "hc_who";
/** A one-time note for the next page ("signed-out"), readable by the page's script. */
export const FLASH_COOKIE = "hc_flash";
