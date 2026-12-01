/**
 * The shop's e-commerce events (owner, 2026-11-30: "we need all the pages analytics, when
 * we pay, wish list"), sent two ways at once with the same event ID:
 * - Meta Pixel standard events: ViewContent, AddToCart, AddToWishlist, InitiateCheckout,
 *   AddPaymentInfo and Purchase (trackMetaEvent);
 * - Google Tag Manager's dataLayer, in Google Analytics 4's e-commerce format (view_item,
 *   add_to_cart, add_to_wishlist, begin_checkout, add_payment_info, purchase), so GTM can
 *   send them to GA4 (owner, the same day: "add the GTM … for the tracking").
 *
 * What is said about items: the variant's SKU, quantity and price, in rupees. Never
 * product names, addresses or customer details, as the tracking consultant asked (product
 * names can describe hair loss). The wishlist saves whole products, so AddToWishlist sends
 * the product's ID (Meta: a "product_group", a catalog item group). Meta gets nothing on
 * private pages (see isPrivatePage); the dataLayer push says `page_private: true` there so
 * GTM can leave those out too.
 */

import { analyticsAllowed, consentFrom, testCodeFrom } from "./consent";
import { isPrivatePage, newEventId, trackMetaEvent } from "./meta-events";
import { isSensitiveProduct } from "./privacy";

export interface MetaItem {
  sku: string;
  quantity: number;
  /** Price paid per unit, as the API gives it ("6399.00"). */
  unitPrice: string | number;
  /** The product's address and name: only to leave sensitive products out, never sent. */
  slug?: string | null;
  name?: string | null;
}

/**
 * The items that may be shared: products whose name or address names a sensitive condition
 * (privacy.ts) are left out (the consultant's review, round 4).
 */
export const shareable = (items: MetaItem[]) =>
  items.filter((item) => !isSensitiveProduct(item.slug, item.name));

const CURRENCY = "INR";

const amount = (value: string | number) => Math.round(Number(value) * 100) / 100;

const totalOf = (items: MetaItem[]) =>
  amount(items.reduce((sum, item) => sum + amount(item.unitPrice) * item.quantity, 0));

const SKU = /^[A-Za-z0-9._-]{1,100}$/;
const MAX_VALUE = 10_000_000;
const okValue = (value: string | number) => {
  const v = Number(value);
  return Number.isFinite(v) && v >= 0 && v <= MAX_VALUE;
};

/**
 * The same item rules as the API's (the consultant's review, 2026-12-01: browser and
 * server validate alike): 1–50 items, each a plain SKU, a whole quantity from 1 to 100 and
 * a price from ₹0 (a complimentary item) to ₹1 crore; a total within the same limits.
 * Anything else sends no event at all, from the browser or the server.
 */
export function itemsOk(items: MetaItem[], value?: string | number): boolean {
  if (items.length === 0 || items.length > 50) return false;
  for (const item of items) {
    if (!SKU.test(item.sku)) return false;
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 100) return false;
    if (!okValue(item.unitPrice)) return false;
  }
  // The items together stay within the limit too (the consultant's review, round 4).
  if (!okValue(totalOf(items))) return false;
  return value === undefined || okValue(value);
}

/** Meta's item parameters for a list of items and their total. */
export function itemParams(items: MetaItem[], value?: string | number): Record<string, unknown> {
  return {
    content_type: "product",
    // Each SKU once (two lines of the same option would otherwise repeat it).
    content_ids: [...new Set(items.map((item) => item.sku))],
    contents: items.map((item) => ({
      id: item.sku,
      quantity: item.quantity,
      item_price: amount(item.unitPrice),
    })),
    num_items: items.reduce((sum, item) => sum + item.quantity, 0),
    value: value === undefined ? totalOf(items) : amount(value),
    currency: CURRENCY,
  };
}

/** GA4's e-commerce object for a list of items and their total. */
export function ga4Ecommerce(
  items: MetaItem[],
  value?: string | number,
  extra?: Record<string, unknown>,
): Record<string, unknown> {
  return {
    currency: CURRENCY,
    value: value === undefined ? totalOf(items) : amount(value),
    items: items.map((item) => ({
      item_id: item.sku,
      price: amount(item.unitPrice),
      quantity: item.quantity,
    })),
    ...extra,
  };
}

function currentPage(): string {
  const loc = (globalThis as { location?: Location }).location;
  return loc ? loc.pathname + loc.search : "";
}

/**
 * Pushes a GA4 e-commerce event to Tag Manager's dataLayer (only where Tag Manager runs),
 * clearing the previous e-commerce object first, as Google recommends.
 */
export function pushDataLayer(
  event: string,
  ecommerce: Record<string, unknown>,
  eventId: string,
): boolean {
  const layer = (globalThis as { dataLayer?: unknown[] }).dataLayer;
  if (!Array.isArray(layer)) return false;
  // Only with analytics consent (Accept all or Analytics only); never from a test session (GA4's reports stay real).
  const cookies = (globalThis as { document?: Document }).document?.cookie ?? "";
  if (!analyticsAllowed(consentFrom(cookies)) || testCodeFrom(cookies)) return false;
  layer.push({ ecommerce: null });
  layer.push({ event, event_id: eventId, page_private: isPrivatePage(currentPage()), ecommerce });
  return true;
}

/** Sends one shop event to Meta and Tag Manager, with the same event ID; returns it, or null. */
function send(
  meta: { name: string; params: Record<string, unknown> },
  ga4: { event: string; ecommerce: Record<string, unknown> },
  fixedId?: string,
): string | null {
  const metaId = trackMetaEvent(meta.name, meta.params, fixedId ? { eventID: fixedId } : undefined);
  const id = metaId ?? fixedId ?? newEventId();
  const pushed = pushDataLayer(ga4.event, ga4.ecommerce, id);
  return metaId || pushed ? id : null;
}

/** A product page (or the home page's quick view) opened, with its chosen option. */
export function trackViewContent(item: Omit<MetaItem, "quantity">): string | null {
  const items = shareable([{ ...item, quantity: 1 }]);
  if (items.length === 0 || !itemsOk(items)) return null;
  return send(
    { name: "ViewContent", params: itemParams(items) },
    { event: "view_item", ecommerce: ga4Ecommerce(items) },
  );
}

/** Added to the bag. */
export function trackAddToCart(item: MetaItem): string | null {
  if (shareable([item]).length === 0 || !itemsOk([item])) return null;
  return send(
    { name: "AddToCart", params: itemParams([item]) },
    { event: "add_to_cart", ecommerce: ga4Ecommerce([item]) },
  );
}

/** Saved to the wishlist (a whole product). */
export function trackAddToWishlist(productId: string, name?: string): string | null {
  if (isSensitiveProduct(name)) return null;
  return send(
    {
      name: "AddToWishlist",
      params: { content_type: "product_group", content_ids: [productId], currency: CURRENCY },
    },
    {
      event: "add_to_wishlist",
      ecommerce: { currency: CURRENCY, items: [{ item_id: productId, item_group_id: productId }] },
    },
  );
}

let lastCheckout: string | null = null;

/**
 * Checkout started: the checkout page, or Razorpay's Magic Checkout window (from the bag or
 * Buy now), with the items and total. `items` null (never expected): only how many. The
 * same bag and total again (coming back to the page) is not counted twice.
 */
export function trackInitiateCheckout(
  items: MetaItem[] | null,
  value?: string | number,
  numItems?: number,
): string | null {
  if (items) {
    items = shareable(items);
    if (items.length === 0) return null;
  }
  if (items ? !itemsOk(items, value) : !Number.isInteger(numItems) || (numItems ?? 0) < 1)
    return null;
  const params = items
    ? itemParams(items, value)
    : { num_items: numItems ?? 0, currency: CURRENCY };
  const signature = JSON.stringify(params);
  if (signature === lastCheckout) return null;
  const eventID = send(
    { name: "InitiateCheckout", params },
    {
      event: "begin_checkout",
      ecommerce: items ? ga4Ecommerce(items, value) : { currency: CURRENCY, items: [] },
    },
  );
  if (eventID) lastCheckout = signature;
  return eventID;
}

const paymentInfoSent = new Set<string>();

/**
 * The shopper submitted their payment details in Razorpay's window (the consultant's
 * review, 2026-12-01: not merely opening it): sent when Razorpay hands back a payment, or
 * reports a payment attempt that failed. Once per order on this page.
 */
export function trackAddPaymentInfo(value: string | number, orderNumber: string): string | null {
  const key = orderNumber.toUpperCase();
  if (paymentInfoSent.has(key) || !okValue(value)) return null;
  paymentInfoSent.add(key);
  return send(
    { name: "AddPaymentInfo", params: { value: amount(value), currency: CURRENCY } },
    {
      event: "add_payment_info",
      ecommerce: { currency: CURRENCY, value: amount(value), payment_type: "Razorpay", items: [] },
    },
  );
}

const PURCHASES_KEY = "hc-meta-purchases";

function countedPurchases(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(PURCHASES_KEY) ?? "[]") as unknown;
    return Array.isArray(list) ? list.filter((n): n is string => typeof n === "string") : [];
  } catch {
    return [];
  }
}

/**
 * An order placed and confirmed (paid online, or cash on delivery). Counted once per order:
 * its event ID is fixed (`purchase-HC-100001`, also GA4's transaction_id is the order
 * number), so Meta and GA4 keep one even if it is sent twice or later also from the
 * server, and this device remembers the orders it has counted.
 */
export function trackPurchase(
  orderNumber: string,
  allItems: MetaItem[],
  value: string | number,
  options: { testOrder?: boolean } = {},
): string | null {
  const key = orderNumber.toUpperCase();
  if (countedPurchases().includes(key)) return null;
  // A test order stays a test order (the consultant's review, round 4): no browser Pixel or
  // GA4 Purchase ever, also when revisited after the test session ended.
  if (options.testOrder) return null;
  if (!itemsOk(allItems, value)) return null;
  // Sensitive products are left out; with none left, the total only.
  const items = shareable(allItems);
  const params =
    items.length > 0 ? itemParams(items, value) : { value: amount(value), currency: CURRENCY };
  const eventID = send(
    { name: "Purchase", params },
    { event: "purchase", ecommerce: ga4Ecommerce(items, value, { transaction_id: key }) },
    `purchase-${key}`,
  );
  if (eventID)
    try {
      localStorage.setItem(PURCHASES_KEY, JSON.stringify([...countedPurchases(), key].slice(-50)));
    } catch {
      // Private browsing: Meta and GA4 still keep one per ID.
    }
  return eventID;
}

/** Tests only. */
export function resetShopEventsForTests(): void {
  lastCheckout = null;
  paymentInfoSent.clear();
}
