/**
 * Meta Pixel (owner, 2026-11-30: "add this in the header for every page"): Facebook and
 * Instagram ad measurement. The pixel ID comes from META_PIXEL_ID (the live shop only), so
 * test and local copies never send visits. Meta's standard snippet: fbq is set up and the
 * pixel started at once, in <head>; Meta's library itself is fetched once the page has
 * finished loading, so it never slows the first view (like Clarity). It names no website
 * address.
 *
 * Page views (owner, 2026-11-30: "Add the usePathname PageView with event IDs"): Meta's own
 * page-change tracking is switched off (fbq.disablePushState), and MetaPixelPageViews sends
 * exactly one PageView per page the visitor opens, the first included, each with its own
 * event ID, so the Conversions API can later send the same event without it counting twice.
 *
 * Privacy (owner, the same day, with their tracking consultant): Meta's automatic events
 * (button clicks with their text, page titles, form details) are off (autoConfig false), so
 * Meta receives only the events the shop sends itself. See meta-events.ts for the pages
 * that send nothing.
 */

/** A Meta Pixel ID, as Events Manager shows it: digits only. */
export const META_PIXEL_ID_PATTERN = /^[0-9]{10,20}$/;

/**
 * Meta's <head> snippet, with its library loaded after the page's load event. It starts the
 * pixel but sends no PageView: MetaPixelPageViews does, once per page.
 */
export function metaPixelScript(id: string, dataset: "live" | "test" = "live"): string {
  if (!META_PIXEL_ID_PATTERN.test(id)) throw new Error(`Not a Meta Pixel ID: ${id}`);
  return (
    // Which dataset this Pixel is (the consultant's review, round 4): in a test session only
    // the separate testing dataset's Pixel loads, and events go to fbq only when they match.
    `window.hcMetaDataset='${dataset}';` +
    "!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?" +
    "n.callMethod.apply(n,arguments):n.queue.push(arguments)};" +
    "if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];n.disablePushState=!0;" +
    "function go(){t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];" +
    "s.parentNode.insertBefore(t,s)}" +
    "if(b.readyState==='complete')go();else f.addEventListener('load',go,{once:true})" +
    "}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');" +
    `fbq('set','autoConfig',false,'${id}');fbq('init','${id}');`
  );
}

/** Meta's <noscript> image, for browsers with JavaScript off. */
export function metaPixelNoscriptSrc(id: string): string {
  if (!META_PIXEL_ID_PATTERN.test(id)) throw new Error(`Not a Meta Pixel ID: ${id}`);
  return `https://www.facebook.com/tr?id=${id}&ev=PageView&noscript=1`;
}
