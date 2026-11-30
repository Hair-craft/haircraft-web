/**
 * Sending Meta Pixel events from the browser (owner, 2026-11-30), each with its own event
 * ID. The Conversions API can later send the same event from the server with the same ID,
 * and Meta then counts it once. Does nothing when the pixel is off (no META_PIXEL_ID).
 */

type Fbq = (...args: unknown[]) => void;

/** A fresh event ID: a random UUID, or an equally unique fallback for older browsers. */
export function newEventId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === "function") return c.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

/**
 * Sends a standard Meta event (PageView, ViewContent, AddToCart, …) with a new event ID.
 * Returns that ID (to pass to the server for the Conversions API), or null when the pixel
 * is off on this copy of the shop.
 */
export function trackMetaEvent(name: string, params?: Record<string, unknown>): string | null {
  const fbq = (globalThis as { fbq?: Fbq }).fbq;
  if (typeof fbq !== "function") return null;
  const eventID = newEventId();
  fbq("track", name, params ?? {}, { eventID });
  return eventID;
}

let lastPage: string | null = null;

/**
 * One PageView for the page at this address (path and query). A repeat for the address
 * just counted (React re-running the effect, a re-render) sends nothing.
 */
export function trackPageView(page: string): string | null {
  if (page === lastPage) return null;
  const eventID = trackMetaEvent("PageView");
  if (eventID) lastPage = page;
  return eventID;
}

/** Tests only: forget the last page counted. */
export function resetPageViewsForTests(): void {
  lastPage = null;
}
