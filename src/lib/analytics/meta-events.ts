/**
 * Sending Meta Pixel events from the browser (owner, 2026-11-30), each with its own event
 * ID. The Conversions API can later send the same event from the server with the same ID,
 * and Meta then counts it once. Does nothing when the pixel is off (no META_PIXEL_ID).
 *
 * Private pages (owner, the same day, with their tracking consultant): Meta reads the page
 * address with every event, so pages whose address names a hair-loss concern, and search
 * results (the visitor's own words), send Meta nothing at all.
 */

type Fbq = (...args: unknown[]) => void;

/**
 * Words in an address that point to hair loss or a scalp condition, at the start of a word
 * ("thinning" and "thining" match; "something" does not).
 */
const HAIR_LOSS_WORDS = /(^|[^a-z])(bald|thin|alopecia|scalp|patchy|chemo|cancer)|hair-?loss/i;

/**
 * True for a page whose address (path and query) must not reach Meta: every hair-concern
 * page (/concern/…), search results (/search, or any `q=` search words), and any address
 * naming hair loss, e.g. /guides/hair-toppers-for-thinning-hair.
 */
export function isPrivatePage(page: string): boolean {
  const [path, query = ""] = page.split("?");
  if (path === "/search" || path.startsWith("/search/")) return true;
  if (path === "/concern" || path.startsWith("/concern/")) return true;
  if (new URLSearchParams(query).has("q")) return true;
  return HAIR_LOSS_WORDS.test(page);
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
 * Sends a standard Meta event (PageView, ViewContent, AddToCart, …) with a new event ID.
 * Returns that ID (to pass to the server for the Conversions API), or null when nothing was
 * sent: the pixel is off on this copy of the shop, or the visitor is on a private page.
 */
export function trackMetaEvent(name: string, params?: Record<string, unknown>): string | null {
  const fbq = (globalThis as { fbq?: Fbq }).fbq;
  if (typeof fbq !== "function") return null;
  if (isPrivatePage(currentPage())) return null;
  const eventID = newEventId();
  fbq("track", name, params ?? {}, { eventID });
  return eventID;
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
