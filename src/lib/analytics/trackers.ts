import { allows, consentFrom, type Purpose } from "./consent";
import { updateGoogleConsent } from "./consent-mode";
import { trackPageView } from "./meta-events";
import { signalPage } from "./page-signal";
import { isPrivatePage } from "./privacy";

/** A tracker's <head> snippet, run only with consent for its purpose and on an approved page. */
export interface TrackerSnippet {
  id: string;
  code: string;
  /** analytics: Tag Manager / GA4, Clarity; marketing: Meta's Pixel. */
  purpose: Purpose;
}

/** The snippets the visitor's choice allows. */
export function allowedSnippets(
  snippets: TrackerSnippet[],
  consent: ReturnType<typeof consentFrom>,
): TrackerSnippet[] {
  return snippets.filter((snippet) => allows(consent, snippet.purpose));
}

/**
 * Starts the trackers the visitor's choice allows (once each) for the page the visitor is
 * on: right after a choice, or when a visitor who has chosen reaches an approved page
 * within the shop (the consultant's review, round 4: never initialised on a private page;
 * the layout leaves them out there). A tracker already running is never started again.
 * Google tags already on the page get the new consent (e.g. Analytics only → Accept all).
 * Then Meta's PageView (marketing only) and Tag Manager's hc_page for this page.
 */
export function startTrackers(snippets: TrackerSnippet[]): boolean {
  const consent = consentFrom(document.cookie);
  const allowed = allowedSnippets(snippets, consent);
  if (allowed.length === 0) return false;
  if (isPrivatePage(location.pathname + location.search)) return false;
  updateGoogleConsent(consent);
  let started = false;
  for (const snippet of allowed) {
    if (document.getElementById(snippet.id)) continue;
    const script = document.createElement("script");
    script.id = snippet.id;
    script.text = snippet.code;
    document.head.appendChild(script);
    started = true;
  }
  trackPageView(location.pathname + location.search);
  signalPage();
  return started;
}
