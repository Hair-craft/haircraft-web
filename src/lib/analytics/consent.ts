/**
 * Tracking consent (owner, 2026-11-30, with the tracking consultant: opt-in, one choice for
 * every tracker). Nothing that tracks visitors (Google Tag Manager / GA4, Microsoft
 * Clarity, Meta's Pixel and the server-side Conversions API) runs until the visitor taps
 * Accept on the cookie banner; Decline, or no answer, means none of them. The choice is a
 * first-party cookie, read by the page and by the shop's server, and can be changed any
 * time from "Cookie settings" in the footer.
 */

export const CONSENT_COOKIE = "hc_consent";
export type Consent = "granted" | "denied";

/** One year, then the banner asks again. */
export const CONSENT_MAX_AGE = 365 * 24 * 3600;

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

/** Cookies the trackers set on this site, removed when consent is withdrawn. */
export const TRACKER_COOKIES = [
  /^_fbp$/,
  /^_fbc$/,
  /^_ga(_.*)?$/,
  /^_gid$/,
  /^_gat.*$/,
  /^_gcl_.*$/,
  /^_cl[a-z]+$/,
  /^CLID$/,
  /^MUID$/,
];

/** The consent in a Cookie header (or document.cookie). */
export function consentFrom(cookieHeader: string | null | undefined): Consent | null {
  const match = /(?:^|;\s*)hc_consent=(granted|denied)(?:;|$)/.exec(cookieHeader ?? "");
  return match ? (match[1] as Consent) : null;
}

/** The test code in a Cookie header (or document.cookie), if this is a test session. */
export function testCodeFrom(cookieHeader: string | null | undefined): string | null {
  const match = /(?:^|;\s*)hc_meta_test=([^;]+)/.exec(cookieHeader ?? "");
  return match && TEST_CODE.test(match[1]) ? match[1] : null;
}

/** Tells the visitor's other tabs that the choice changed (they start or stop trackers). */
export const CONSENT_CHANGED_KEY = "hc-consent-changed";

/** The orders this browser placed (only their numbers), so withdrawing consent covers them. */
const ORDERS_HERE_KEY = "hc-orders-here";

export function rememberOrderHere(orderNumber: string): void {
  try {
    const list = ordersHere().filter((n) => n !== orderNumber.toUpperCase());
    localStorage.setItem(
      ORDERS_HERE_KEY,
      JSON.stringify([...list, orderNumber.toUpperCase()].slice(-20)),
    );
  } catch {
    // Private browsing: the account's orders are still covered.
  }
}

export function ordersHere(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(ORDERS_HERE_KEY) ?? "[]") as unknown;
    return Array.isArray(list) ? list.filter((n): n is string => typeof n === "string") : [];
  } catch {
    return [];
  }
}
