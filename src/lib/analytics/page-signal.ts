import { analyticsAllowed, consentFrom, marketingAllowed, testCodeFrom } from "./consent";
import { isPrivatePage } from "./meta-events";
import { cleanPageUrl } from "./meta-relay";
import { isSensitiveProduct } from "./privacy";

type Clarity = (...args: unknown[]) => void;
type Gtag = (...args: unknown[]) => void;

/** The Tag Manager event for every page (the consultant's review, 2026-12-01). */
export const PAGE_EVENT = "hc_page";

/** What the shop pushes to Tag Manager's dataLayer for each page. */
export interface PageSignal {
  event: typeof PAGE_EVENT;
  /** true on a private page (hair-concern, search, account, sign-in, private details). */
  page_private: boolean;
  /** The address GA4 may use: cleaned (variant/page/sort/utm_* only), private pages as /private-page. */
  page_location: string;
  /** The page before it, cleaned the same way; another site: its origin only. */
  page_referrer: string;
  /** The page title GA4 may use: "Private page" on a private page, never a sensitive title. */
  page_title: string;
  /** Accept all ("granted") or Analytics only ("analytics_only"); nothing is pushed without consent. */
  consent_status: "granted" | "analytics_only";
  /** true in a controlled Meta test session (?meta_test=TEST…): keep it out of GA4 reports. */
  meta_test_session: boolean;
}

/** The address GA4 may see for `href` (private pages as /private-page). */
export function cleanLocation(href: string): string {
  const url = new URL(href);
  return isPrivatePage(url.pathname + url.search)
    ? `${url.origin}/private-page`
    : cleanPageUrl(url);
}

/** The referrer GA4 may see: this shop's pages cleaned, another site as its origin only. */
export function cleanReferrer(referrer: string, origin: string): string {
  if (!referrer) return "";
  try {
    const url = new URL(referrer);
    return url.origin === origin ? cleanLocation(url.href) : `${url.origin}/`;
  } catch {
    return "";
  }
}

/** The signal for the page at `href` (pure, so it is unit-tested). */
export function pageSignal(
  href: string,
  cookies: string,
  page: { title?: string; referrer?: string } = {},
): PageSignal {
  const url = new URL(href);
  const isPrivate = isPrivatePage(url.pathname + url.search);
  const title = page.title ?? "";
  return {
    event: PAGE_EVENT,
    page_private: isPrivate,
    page_location: cleanLocation(href),
    page_referrer: cleanReferrer(page.referrer ?? "", url.origin),
    page_title: isPrivate ? "Private page" : isSensitiveProduct(title) ? "HairCraft" : title,
    consent_status: marketingAllowed(consentFrom(cookies)) ? "granted" : "analytics_only",
    meta_test_session: testCodeFrom(cookies) !== null,
  };
}

/** The last address signalled, so a page is never signalled twice (no double page views). */
let lastSignalled: string | null = null;
/** The page before this one within the shop (its full address; cleaned when used). */
let previousHref: string | null = null;

/**
 * For the page the visitor is on now, only with analytics consent, once per address: sets
 * the cleaned address, referrer and title on Google tags (so GA4's own automatic events,
 * such as scrolls and clicks, never carry a private address or a sensitive title), tells
 * Tag Manager (hc_page), and stops Microsoft Clarity on a private page (until the next full
 * page load, so nothing from that page can be uploaded). Called on every page change and
 * right after a choice.
 */
export function signalPage(): boolean {
  if (!analyticsAllowed(consentFrom(document.cookie))) return false;
  if (location.href === lastSignalled) return false;
  const referrer = previousHref ?? document.referrer;
  previousHref = location.href;
  lastSignalled = location.href;
  const signal = pageSignal(location.href, document.cookie, { title: document.title, referrer });
  const clarity = (window as { clarity?: Clarity }).clarity;
  if (signal.page_private && typeof clarity === "function") clarity("stop");
  const gtag = (window as { gtag?: Gtag }).gtag;
  if (typeof gtag === "function")
    gtag("set", {
      page_location: signal.page_location,
      page_referrer: signal.page_referrer,
      page_title: signal.page_title,
    });
  const layer = (window as { dataLayer?: unknown[] }).dataLayer;
  if (Array.isArray(layer)) layer.push(signal);
  return true;
}

/** For tests: forget the pages signalled so far. */
export function resetPageSignals(): void {
  lastSignalled = null;
  previousHref = null;
}
