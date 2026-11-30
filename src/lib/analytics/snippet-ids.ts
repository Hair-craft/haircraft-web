/**
 * The `id`s of the analytics <script> tags in the root layout. A browser turns every
 * element id into a global name (window[id]), so an id must never equal a name a tracker
 * uses: `id="clarity"` made window.clarity the <script> tag, and Clarity stopped with
 * "a[c] is not a function" (live 2026-11-27 to 2026-11-30, no recordings).
 */
export const SNIPPET_IDS = {
  gtm: "hc-gtm-snippet",
  clarity: "hc-clarity-snippet",
  metaPixel: "hc-meta-pixel-snippet",
} as const;

/** Global names the trackers themselves use; no snippet id may be one of them. */
export const TRACKER_GLOBALS = [
  "clarity",
  "fbq",
  "_fbq",
  "dataLayer",
  "gtag",
  "google_tag_manager",
];
