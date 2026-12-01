import { consentFrom } from "./consent";
import { trackPageView } from "./meta-events";
import { signalPage } from "./page-signal";
import { isPrivatePage } from "./privacy";

/** A tracker's <head> snippet, run only with consent and on an approved page. */
export interface TrackerSnippet {
  id: string;
  code: string;
}

/**
 * Starts the trackers (once each) for the page the visitor is on: right after Accept, or
 * when a visitor who has accepted reaches an approved page within the shop (the consultant's
 * review, round 4: never initialised on a private page; the layout leaves them out there).
 * In a test session `snippets` holds only the testing dataset's Pixel. Then Meta's PageView
 * and Tag Manager's hc_page for this page.
 */
export function startTrackers(snippets: TrackerSnippet[]): boolean {
  if (consentFrom(document.cookie) !== "granted") return false;
  if (isPrivatePage(location.pathname + location.search)) return false;
  let started = false;
  for (const snippet of snippets) {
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
