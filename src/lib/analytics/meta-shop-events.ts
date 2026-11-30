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

import { isPrivatePage, newEventId, trackMetaEvent } from "./meta-events";

export interface MetaItem {
  sku: string;
  quantity: number;
  /** Price paid per unit, as the API gives it ("6399.00"). */
  unitPrice: string | number;
}

const CURRENCY = "INR";

const amount = (value: string | number) => Math.round(Number(value) * 100) / 100;

const totalOf = (items: MetaItem[]) =>
  amount(items.reduce((sum, item) => sum + amount(item.unitPrice) * item.quantity, 0));

/** Meta's item parameters for a list of items and their total. */
export function itemParams(items: MetaItem[], value?: string | number): Record<string, unknown> {
  return {
    content_type: "product",
    content_ids: items.map((item) => item.sku),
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
  const items = [{ ...item, quantity: 1 }];
  return send(
    { name: "ViewContent", params: itemParams(items) },
    { event: "view_item", ecommerce: ga4Ecommerce(items) },
  );
}

/** Added to the bag. */
export function trackAddToCart(item: MetaItem): string | null {
  return send(
    { name: "AddToCart", params: itemParams([item]) },
    { event: "add_to_cart", ecommerce: ga4Ecommerce([item]) },
  );
}

/** Saved to the wishlist (a whole product). */
export function trackAddToWishlist(productId: string): string | null {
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

/** Razorpay's payment window opened for an order. */
export function trackAddPaymentInfo(value: string | number): string | null {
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
  items: MetaItem[],
  value: string | number,
): string | null {
  const key = orderNumber.toUpperCase();
  if (countedPurchases().includes(key)) return null;
  const eventID = send(
    { name: "Purchase", params: itemParams(items, value) },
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
}
