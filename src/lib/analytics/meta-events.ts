/**
 * Sending Meta Pixel events from the browser (owner, 2026-11-30), each with its own event
 * ID. The Conversions API can later send the same event from the server with the same ID,
 * and Meta then counts it once. Does nothing when the pixel is off (no META_PIXEL_ID).
 *
 * Private pages (owner, the same day, with their tracking consultant): Meta reads the page
 * address with every event, so these pages send Meta nothing at all:
 * - addresses naming a hair-loss concern, and search results (the visitor's own words);
 * - addresses carrying a private code, e.g. a guest's order link (`?t=…`), which opens
 *   their order, address and phone number;
 * - a page whose `next`/`back` address is one of those (e.g. /sign-in?next=/concern/…).
 */

import { consentFrom, testCodeFrom } from "./consent";

type Fbq = (...args: unknown[]) => void;

/** The page's cookies (empty on the server). */
const pageCookies = () => (globalThis as { document?: Document }).document?.cookie ?? "";

/**
 * Words that point to hair loss or a scalp condition, at the start of a word
 * ("thinning" and "thining" match; "something" does not).
 */
const HAIR_LOSS_WORDS = /(^|[^a-z])(bald|thin|alopecia|scalp|patchy|chemo|cancer)|hair-?loss/i;

/**
 * Pages never tracked: hair-concern pages, search, the customer's account and the sign-in
 * pages (the consultant's review, 2026-12-01: the same list as the API's, so browser and
 * server exclude exactly the same pages).
 */
export const PRIVATE_PATHS =
  /^\/(concern|search|account|sign-in|register|add-phone|forgot-password)(\/|$)/;

/** Query names that carry a private code or a visitor's search words. */
const PRIVATE_PARAMS = ["q", "t", "token", "code", "key", "otp", "signature", "email", "phone"];

function decoded(text: string): string {
  try {
    return decodeURIComponent(text.replace(/\+/g, " "));
  } catch {
    return text;
  }
}

/**
 * True for a page whose address (path and query) must not reach Meta: every hair-concern
 * page (/concern/…), search results, any address naming hair loss (e.g.
 * /guides/hair-toppers-for-thinning-hair), and any address with a private code (`?t=`).
 */
export function isPrivatePage(page: string): boolean {
  const [rawPath, query = ""] = page.split("?");
  const path = decoded(rawPath);
  if (PRIVATE_PATHS.test(path)) return true;
  if (HAIR_LOSS_WORDS.test(path)) return true;
  const params = new URLSearchParams(query);
  if (PRIVATE_PARAMS.some((name) => params.has(name))) return true;
  for (const value of params.values()) {
    if (HAIR_LOSS_WORDS.test(value)) return true;
    if (value.startsWith("/") && value !== page && isPrivatePage(value)) return true;
  }
  return false;
}

function currentPage(): string {
  const loc = (globalThis as { location?: Location }).location;
  return loc ? loc.pathname + loc.search : "";
}

/** A fresh event ID: a random UUID, or an equally unique fallback for older browsers. */
export function newEventId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === "function") return c.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

/**
 * Sends a standard Meta event (PageView, ViewContent, AddToCart, …) with an event ID: a new
 * one, or `eventID` when the event has a fixed one (Purchase: one per order). Returns that
 * ID (to pass to the server for the Conversions API), or null when nothing was sent: the
 * pixel is off on this copy of the shop, the visitor is on a private page, or hasn't
 * accepted tracking.
 *
 * Consent is checked here on its own, before anything is sent (the consultant's review,
 * 2026-12-01), not only by the banner: an event never leaves without hc_consent=granted,
 * even in another tab after consent was withdrawn. In a controlled test session
 * (?meta_test=TEST12345) the browser's Pixel sends nothing at all; the event goes only to
 * the shop's server, which sends it to Meta's Test events (never production reporting).
 */
export function trackMetaEvent(
  name: string,
  params?: Record<string, unknown>,
  options?: { eventID?: string },
): string | null {
  const fbq = (globalThis as { fbq?: Fbq }).fbq;
  if (typeof fbq !== "function") return null;
  const cookies = pageCookies();
  if (consentFrom(cookies) !== "granted") return null;
  if (isPrivatePage(currentPage())) return null;
  const eventID = options?.eventID ?? newEventId();
  if (!testCodeFrom(cookies)) fbq("track", name, params ?? {}, { eventID });
  // Purchase goes to Meta from the API (the confirmed order), never through the relay.
  if (name !== "Purchase") relayToServer(name, eventID, params ?? {});
  return eventID;
}

/**
 * The same event to the shop's server (/bff/signal), which relays it to Meta's Conversions
 * API with the same event id (owner, 2026-11-30), so Meta still gets it when an ad blocker
 * stops Meta's own script, and counts it once when both arrive. sendBeacon survives the page
 * closing or moving on (e.g. Magic Checkout leaving for the order page).
 */
function relayToServer(name: string, eventId: string, custom: Record<string, unknown>): void {
  try {
    const nav = (globalThis as { navigator?: Navigator }).navigator;
    const loc = (globalThis as { location?: Location }).location;
    if (!nav || !loc) return;
    const body = JSON.stringify({
      name,
      eventId,
      url: loc.href,
      time: Math.floor(Date.now() / 1000),
      custom,
    });
    const sent =
      typeof nav.sendBeacon === "function" &&
      nav.sendBeacon("/bff/signal", new Blob([body], { type: "application/json" }));
    if (!sent && typeof fetch === "function")
      void fetch("/bff/signal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => undefined);
  } catch {
    // Analytics never gets in the way of shopping.
  }
}

let lastPage: string | null = null;

/**
 * One PageView for the page at this address (path and query). A repeat for the address
 * just counted (React re-running the effect, a re-render) sends nothing, and so does a
 * private page.
 */
export function trackPageView(page: string): string | null {
  if (page === lastPage) return null;
  lastPage = page;
  if (isPrivatePage(page)) return null;
  const eventID = trackMetaEvent("PageView");
  if (!eventID) lastPage = null;
  return eventID;
}

/** Tests only: forget the last page counted. */
export function resetPageViewsForTests(): void {
  lastPage = null;
}
