/**
 * The shop's Meta standard events (owner, 2026-11-30: "we need all the pages analytics,
 * when we pay, wish list"): ViewContent, AddToCart, AddToWishlist, InitiateCheckout,
 * AddPaymentInfo and Purchase, each with an event ID (trackMetaEvent).
 *
 * What Meta is told about items: the variant's SKU (content_ids, content_type "product"),
 * quantity and price, in rupees. Never product names, addresses or customer details, as
 * the tracking consultant asked (product names can describe hair loss). The wishlist saves
 * whole products, so AddToWishlist sends the product's ID as a "product_group" (a catalog
 * item group). Private pages send nothing (see isPrivatePage).
 */

import { trackMetaEvent } from "./meta-events";

export interface MetaItem {
  sku: string;
  quantity: number;
  /** Price paid per unit, as the API gives it ("6399.00"). */
  unitPrice: string | number;
}

const CURRENCY = "INR";

const amount = (value: string | number) => Math.round(Number(value) * 100) / 100;

/** Meta's item parameters for a list of items and their total. */
export function itemParams(items: MetaItem[], value?: string | number): Record<string, unknown> {
  const total =
    value === undefined
      ? items.reduce((sum, item) => sum + amount(item.unitPrice) * item.quantity, 0)
      : amount(value);
  return {
    content_type: "product",
    content_ids: items.map((item) => item.sku),
    contents: items.map((item) => ({
      id: item.sku,
      quantity: item.quantity,
      item_price: amount(item.unitPrice),
    })),
    num_items: items.reduce((sum, item) => sum + item.quantity, 0),
    value: amount(total),
    currency: CURRENCY,
  };
}

/** A product page (or the home page's quick view) opened, with its chosen option. */
export function trackViewContent(item: Omit<MetaItem, "quantity">): string | null {
  return trackMetaEvent("ViewContent", itemParams([{ ...item, quantity: 1 }]));
}

/** Added to the bag. */
export function trackAddToCart(item: MetaItem): string | null {
  return trackMetaEvent("AddToCart", itemParams([item]));
}

/** Saved to the wishlist (a whole product). */
export function trackAddToWishlist(productId: string): string | null {
  return trackMetaEvent("AddToWishlist", {
    content_type: "product_group",
    content_ids: [productId],
    currency: CURRENCY,
  });
}

let lastCheckout: string | null = null;

/**
 * Checkout started: the checkout page with its bag and total, or Razorpay's Magic
 * Checkout window (which knows only how many items). The same bag and total again (coming
 * back to the page) is not counted twice.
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
  const eventID = trackMetaEvent("InitiateCheckout", params);
  if (eventID) lastCheckout = signature;
  return eventID;
}

/** Razorpay's payment window opened for an order. */
export function trackAddPaymentInfo(value: string | number): string | null {
  return trackMetaEvent("AddPaymentInfo", { value: amount(value), currency: CURRENCY });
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
 * its event ID is fixed (`purchase-HC-100001`), so Meta keeps one even if it is sent twice
 * or later also from the server, and this device remembers the orders it has counted.
 */
export function trackPurchase(
  orderNumber: string,
  items: MetaItem[],
  value: string | number,
): string | null {
  const key = orderNumber.toUpperCase();
  if (countedPurchases().includes(key)) return null;
  const eventID = trackMetaEvent("Purchase", itemParams(items, value), {
    eventID: `purchase-${key}`,
  });
  if (eventID)
    try {
      localStorage.setItem(PURCHASES_KEY, JSON.stringify([...countedPurchases(), key].slice(-50)));
    } catch {
      // Private browsing: Meta still keeps one per event ID.
    }
  return eventID;
}

/** Tests only. */
export function resetShopEventsForTests(): void {
  lastCheckout = null;
}
