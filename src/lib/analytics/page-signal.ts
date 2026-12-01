import { consentFrom, testCodeFrom } from "./consent";
import { isPrivatePage } from "./meta-events";
import { cleanPageUrl } from "./meta-relay";

type Clarity = (...args: unknown[]) => void;

/** The Tag Manager event for every page (the consultant's review, 2026-12-01). */
export const PAGE_EVENT = "hc_page";

/** What the shop pushes to Tag Manager's dataLayer for each page. */
export interface PageSignal {
  event: typeof PAGE_EVENT;
  /** true on a private page (hair-concern, search, account, sign-in, private details). */
  page_private: boolean;
  /** The address GA4 may use: cleaned (variant/page/sort/utm_* only), private pages as /private-page. */
  page_location: string;
  /** Always "granted": nothing is pushed (Tag Manager isn't even loaded) without consent. */
  consent_status: "granted";
  /** true in a controlled Meta test session (?meta_test=TEST…): keep it out of GA4 reports. */
  meta_test_session: boolean;
}

/** The signal for the page at `href` (pure, so it is unit-tested). */
export function pageSignal(href: string, cookies: string): PageSignal {
  const url = new URL(href);
  const isPrivate = isPrivatePage(url.pathname + url.search);
  return {
    event: PAGE_EVENT,
    page_private: isPrivate,
    page_location: isPrivate ? `${url.origin}/private-page` : cleanPageUrl(url),
    consent_status: "granted",
    meta_test_session: testCodeFrom(cookies) !== null,
  };
}

/**
 * For the page the visitor is on now, only with consent: tells Tag Manager (hc_page) and
 * stops Microsoft Clarity on a private page (until the next full page load, so nothing
 * from that page can be uploaded). Called on every page change and right after Accept.
 */
export function signalPage(): void {
  if (consentFrom(document.cookie) !== "granted") return;
  const signal = pageSignal(location.href, document.cookie);
  const clarity = (window as { clarity?: Clarity }).clarity;
  if (signal.page_private && typeof clarity === "function") clarity("stop");
  const layer = (window as { dataLayer?: unknown[] }).dataLayer;
  if (Array.isArray(layer)) layer.push(signal);
}
