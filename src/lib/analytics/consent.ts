/**
 * Tracking consent (owner, 2026-11-30: opt-in; 2026-12-01, the consultant's Consent Mode v2
 * request: three choices). Nothing that tracks visitors runs until the visitor chooses on
 * the cookie banner:
 *   "granted"   (Accept all):     analytics (Tag Manager / GA4, Microsoft Clarity) and
 *                                 marketing (Meta's Pixel and Conversions API, Google's ad signals);
 *   "analytics" (Analytics only): analytics only;
 *   "denied"    (Reject all), or no answer: none of them.
 * The choice is a first-party cookie, read by the page and by the shop's server, and can be
 * changed any time from "Cookie settings" in the footer.
 */

export const CONSENT_COOKIE = "hc_consent";
export type Consent = "granted" | "analytics" | "denied";

/** What a tracker is used for; each needs its own consent. */
export type Purpose = "analytics" | "marketing";

/** One year, then the banner asks again. */
export const CONSENT_MAX_AGE = 365 * 24 * 3600;

/** Analytics (Tag Manager / GA4, Clarity): Accept all or Analytics only. */
export function analyticsAllowed(consent: Consent | null | undefined): boolean {
  return consent === "granted" || consent === "analytics";
}

/** Marketing (Meta Pixel and Conversions API, Google ads signals): Accept all only. */
export function marketingAllowed(consent: Consent | null | undefined): boolean {
  return consent === "granted";
}

/** Whether `consent` allows a tracker used for `purpose`. */
export function allows(consent: Consent | null | undefined, purpose: Purpose): boolean {
  return purpose === "analytics" ? analyticsAllowed(consent) : marketingAllowed(consent);
}

/** The stored choice, if it is one of the three. */
export function asConsent(value: string | null | undefined): Consent | null {
  return value === "granted" || value === "analytics" || value === "denied" ? value : null;
}

/**
 * A controlled test session (the consultant: "isolated testing for controlled
 * transactions"): opening the shop with ?meta_test=TEST12345 (the code from Meta's Test
 * events) marks this browser's server events and orders as test traffic, until the
 * browser closes or ?meta_test=off.
 */
export const TEST_COOKIE = "hc_meta_test";
export const TEST_CODE = /^TEST\d{1,12}$/;

/** The opener for the banner (the footer's "Cookie settings"). */
export const OPEN_CONSENT_EVENT = "hc:consent-open";

/** Cookies the analytics trackers set (GA4, Clarity), removed when analytics is withdrawn. */
export const ANALYTICS_COOKIES = [
  /^_ga(_.*)?$/,
  /^_gid$/,
  /^_gat.*$/,
  /^_cl[a-z]+$/,
  /^CLID$/,
  /^MUID$/,
];

/** Cookies the marketing trackers set (Meta, Google ads), removed when marketing is withdrawn. */
export const MARKETING_COOKIES = [/^_fbp$/, /^_fbc$/, /^_gcl_.*$/];

/** Every tracker cookie on this site. */
export const TRACKER_COOKIES = [...ANALYTICS_COOKIES, ...MARKETING_COOKIES];

/** The consent in a Cookie header (or document.cookie). */
export function consentFrom(cookieHeader: string | null | undefined): Consent | null {
  const match = /(?:^|;\s*)hc_consent=(granted|analytics|denied)(?:;|$)/.exec(cookieHeader ?? "");
  return match ? (match[1] as Consent) : null;
}

/**
 * The test code in a Cookie header (or document.cookie), if this browser is in a test
 * session. The cookie is signed by the shop's server (`TEST18693.<expiry>.<signature>`,
 * 2026-12-02); the browser only reads the code to keep its own events out of the live
 * Pixel and Tag Manager. Whether it counts is decided on the server
 * (`verifiedTestCode` in test-session.ts): a made-up cookie changes nothing there.
 */
export function testCodeFrom(cookieHeader: string | null | undefined): string | null {
  const match =
    /(?:^|;\s*)hc_meta_test=(TEST\d{1,12})(?:\.|%2E)\d{1,12}(?:\.|%2E)[A-Za-z0-9_-]{20,100}(?:;|$)/.exec(
      cookieHeader ?? "",
    );
  return match ? match[1] : null;
}

/** Tells the visitor's other tabs that the choice changed (they start or stop trackers). */
export const CONSENT_CHANGED_KEY = "hc-consent-changed";
