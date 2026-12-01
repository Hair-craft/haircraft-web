/**
 * What may reach Meta, GA4 and Clarity (the consultant's review, 2026-12-01, round 4:
 * "use restrictive approved-page and parameter rules"). The API applies the very same rules
 * (meta-capi.rules.ts) as its second check. Pure, so the rules are unit-tested.
 *
 * 1. Approved pages only: a page is tracked only if its path is one of APPROVED_PAGES;
 *    every other page (hair concerns, search, account, sign-in, anything new) is private.
 * 2. No sensitive words: a product, category or guide address naming hair loss or a scalp
 *    or medical condition is private too (SENSITIVE_WORDS).
 * 3. Approved parameters only: KEPT_PARAMS with plain values survive; any value that looks
 *    like personal data (an @, a run of 7+ digits) or a private parameter name makes the
 *    whole page private; anything else is simply left out.
 */

/** Words that point to hair loss or a scalp or medical condition, at the start of a word. */
export const SENSITIVE_WORDS =
  /(^|[^a-z])(bald|thin|alopecia|scalp|patchy|chemo|cancer|receding|hairline|medical|disease|illness)|hair-?loss|hair-?line/i;

/** The shop's pages that may be tracked. Anything else is private. */
export const APPROVED_PAGES: readonly RegExp[] = [
  /^\/$/,
  /^\/shop$/,
  /^\/shop\/[a-z0-9-]{1,100}$/,
  /^\/product\/[a-z0-9-]{1,120}$/,
  /^\/cart$/,
  /^\/checkout$/,
  /^\/checkout\/placed(\/HC-\d{4,10})?$/i,
  /^\/wishlist$/,
  /^\/(about|faq|shipping|returns|contact|privacy|terms)$/,
  /^\/guides$/,
  /^\/guides\/[a-z0-9-]{1,120}$/,
];

/** Query parameters that may stay, with plain values only. */
export const KEPT_PARAMS = [
  "variant",
  "page",
  "sort",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
];
const PLAIN_VALUE = /^[A-Za-z0-9._-]{1,60}$/;

/** Parameter names that carry a private code, search words or contact details. */
const PRIVATE_PARAMS = [
  "q",
  "t",
  "token",
  "code",
  "key",
  "otp",
  "signature",
  "email",
  "phone",
  "next",
  "back",
];

/** Something that looks like personal data: an email address, or 7+ digits in a row. */
const PERSONAL = /@|%40|\d{7,}/;

function decoded(text: string): string {
  try {
    return decodeURIComponent(text.replace(/\+/g, " "));
  } catch {
    return text;
  }
}

/** True for a page that must not reach Meta, GA4 or Clarity. */
export function isPrivatePage(page: string): boolean {
  const [rawPath, query = ""] = page.split("?");
  const path = decoded(rawPath);
  if (!APPROVED_PAGES.some((pattern) => pattern.test(path))) return true;
  if (SENSITIVE_WORDS.test(path)) return true;
  const params = new URLSearchParams(query);
  if (PRIVATE_PARAMS.some((name) => params.has(name))) return true;
  for (const value of params.values())
    if (PERSONAL.test(value) || SENSITIVE_WORDS.test(value)) return true;
  return false;
}

/** The approved parameters of an address, with plain values only (others left out). */
export function keptParams(params: URLSearchParams): URLSearchParams {
  const kept = new URLSearchParams();
  for (const name of KEPT_PARAMS) {
    const value = params.get(name);
    if (value !== null && PLAIN_VALUE.test(value) && !SENSITIVE_WORDS.test(value))
      kept.set(name, value);
  }
  return kept;
}

/**
 * A product whose name or address names a sensitive condition (e.g. a receding-hairline
 * topper): it is left out of the items in AddToCart, checkout and Purchase events, and its
 * page is private.
 */
export function isSensitiveProduct(...texts: (string | null | undefined)[]): boolean {
  return texts.some((text) => !!text && SENSITIVE_WORDS.test(text.replace(/\s+/g, "-")));
}
