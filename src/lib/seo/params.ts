/**
 * Address parameters that only say where a visitor came from (ads, emails, social posts)
 * and never change what a page shows (SEO audit, 2026-12-02). A list page reached with
 * them is the same page: indexable, with its plain canonical. Filters and sorting do
 * change the list, so those views stay noindex.
 */
const TRACKING = new Set([
  "fbclid",
  "gclid",
  "gbraid",
  "wbraid",
  "dclid",
  "msclkid",
  "ttclid",
  "twclid",
  "li_fat_id",
  "igshid",
  "srsltid",
  "_gl",
  "mc_cid",
  "mc_eid",
  "ref",
  "meta_test",
]);

export function isTrackingParam(key: string): boolean {
  return key.startsWith("utm_") || TRACKING.has(key);
}

type Params = Record<string, string | string[] | undefined>;

/**
 * The ad and campaign tags of an address (utm_*, gclid, fbclid…), so a page that tidies
 * its address keeps them: GA4 reads the campaign and Meta the click id from the address
 * after the redirect (management review, 2026-12-28). `meta_test` is handled earlier by
 * the proxy and never kept.
 */
export function trackingOnly(params: Params): Params {
  return Object.fromEntries(
    Object.entries(params).filter(([key]) => isTrackingParam(key) && key !== "meta_test"),
  );
}

/** Everything but the ad and campaign tags: what the page itself is about. */
export function withoutTracking(params: Params): Params {
  return Object.fromEntries(Object.entries(params).filter(([key]) => !isTrackingParam(key)));
}

/** `href` with the address's ad and campaign tags added back (after its own query). */
export function keepTracking(href: string, params: Params): string {
  const tags = new URLSearchParams();
  for (const [key, value] of Object.entries(trackingOnly(params)))
    for (const v of Array.isArray(value) ? value : [value ?? ""]) tags.append(key, v);
  const extra = tags.toString();
  if (!extra) return href;
  return `${href}${href.includes("?") ? "&" : "?"}${extra}`;
}

/** true when the address filters or re-sorts the list (anything but the page and tracking). */
export function isRefinedView(params: Record<string, unknown>): boolean {
  return Object.keys(params).some((key) => key !== "page" && !isTrackingParam(key));
}
