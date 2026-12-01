/**
 * The shop's server relays each Meta event the browser sends to /bff/signal on to the API,
 * which sends it to Meta's Conversions API (owner, 2026-11-30: "build the server-side
 * Conversions API events"). The server adds what only it sees: the visitor's IP and
 * browser, and Meta's _fbp / _fbc cookies. Same event id as the browser's Pixel, so Meta
 * counts each event once. Never relayed: private pages (see isPrivatePage), visitors who
 * haven't accepted tracking (the route checks), and Purchase (the API sends it itself from
 * the confirmed order, once per order). Pure, so the rules are unit-tested.
 */

import { isPrivatePage } from "./meta-events";

export const RELAYED_EVENTS = [
  "PageView",
  "ViewContent",
  "AddToCart",
  "AddToWishlist",
  "InitiateCheckout",
  "AddPaymentInfo",
] as const;

/**
 * Query parameters that may stay in an event's page address (the consultant's review,
 * 2026-11-30: "remove unnecessary query parameters and sensitive information"); every other
 * one (fbclid, search words, codes, emails, test codes…) is removed. The API keeps the same
 * list.
 */
export const KEPT_URL_PARAMS = [
  "variant",
  "page",
  "sort",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
];

export interface RelayClient {
  ip: string | null;
  userAgent: string | null;
  fbp: string | null;
  fbc: string | null;
}

/** What the API's /meta/events takes. */
export interface RelayPayload {
  /** The visitor accepted tracking (the route relays nothing otherwise). */
  consent: "granted";
  /** A controlled test session's Meta Test events code (these events are test traffic only). */
  testEventCode?: string;
  events: {
    name: string;
    eventId: string;
    url: string;
    time: number;
    custom: Record<string, unknown>;
  }[];
  client: RelayClient;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The page address as Meta may see it: path and KEPT_URL_PARAMS only, no fragment. */
export function cleanPageUrl(page: URL): string {
  const kept = new URLSearchParams();
  for (const name of KEPT_URL_PARAMS) {
    const value = page.searchParams.get(name);
    if (value !== null && value.length <= 100 && !isPrivatePage(`/?x=${encodeURIComponent(value)}`))
      kept.set(name, value);
  }
  const query = kept.toString();
  // An order page without its order number (the consultant's review: neutral addresses).
  const path = page.pathname.startsWith("/checkout/placed/") ? "/checkout/placed" : page.pathname;
  return `${page.origin}${path}${query ? `?${query}` : ""}`;
}

/**
 * Meta's click id cookie value: the _fbc cookie, or, on the page an ad click landed on,
 * one made from its `fbclid` (fb.1.<time in ms>.<fbclid>), as Meta describes.
 */
export function clickId(fbcCookie: string | null, pageUrl: URL, nowMs: number): string | null {
  if (fbcCookie) return fbcCookie;
  const fbclid = pageUrl.searchParams.get("fbclid");
  return fbclid && /^[A-Za-z0-9_-]{1,400}$/.test(fbclid) ? `fb.1.${nowMs}.${fbclid}` : null;
}

/**
 * The event to relay, or null: an unknown event, an address that isn't this shop's, or a
 * private page (a hair-concern page, search, a guest's order link…). Only for a visitor
 * who accepted tracking: the route checks the consent cookie before calling this.
 */
export function relayPayload(
  raw: unknown,
  shopOrigin: string,
  client: { ip: string | null; userAgent: string | null },
  cookies: { fbp: string | null; fbc: string | null },
  nowMs: number,
  testEventCode: string | null = null,
): RelayPayload | null {
  if (!isRecord(raw)) return null;
  const { name, eventId, url, time, custom } = raw;
  if (typeof name !== "string" || !(RELAYED_EVENTS as readonly string[]).includes(name))
    return null;
  if (typeof eventId !== "string" || !/^[A-Za-z0-9._-]{1,100}$/.test(eventId)) return null;
  if (typeof url !== "string" || url.length > 2000) return null;
  let page: URL;
  try {
    page = new URL(url);
  } catch {
    return null;
  }
  if (page.origin !== shopOrigin) return null;
  if (isPrivatePage(page.pathname + page.search)) return null;
  return {
    consent: "granted",
    ...(testEventCode ? { testEventCode } : {}),
    events: [
      {
        name,
        eventId,
        url: cleanPageUrl(page),
        time: typeof time === "number" ? Math.floor(time) : Math.floor(nowMs / 1000),
        custom: isRecord(custom) ? custom : {},
      },
    ],
    client: {
      ip: client.ip,
      userAgent: client.userAgent ? client.userAgent.slice(0, 512) : null,
      fbp: cookies.fbp,
      fbc: clickId(cookies.fbc, page, nowMs),
    },
  };
}
