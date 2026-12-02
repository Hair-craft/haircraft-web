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

/** true when the address filters or re-sorts the list (anything but the page and tracking). */
export function isRefinedView(params: Record<string, unknown>): boolean {
  return Object.keys(params).some((key) => key !== "page" && !isTrackingParam(key));
}
