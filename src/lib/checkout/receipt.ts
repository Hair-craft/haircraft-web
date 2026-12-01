/**
 * A guest's private order link (Magic Checkout: `/checkout/placed/HC-…?t=<48 hex>`, also in
 * their order emails). The code must not stay in the page address, where analytics would
 * see it (the consultant's review, 2026-12-01: "order access links"): the shop moves it
 * into a private, server-only cookie for that order and shows the page at its plain
 * address. Pure, so the rules are unit-tested.
 */

export const RECEIPT_TOKEN = /^[0-9a-f]{48}$/;
const ORDER_PATH = /^\/checkout\/placed\/(HC-\d{4,10})$/i;

/** Thirty days, like the link's usefulness for following the order. */
export const RECEIPT_COOKIE_MAX_AGE = 30 * 24 * 3600;

/** The cookie holding one order's private code. */
export const receiptCookieName = (orderNumber: string) => `hc_receipt_${orderNumber.toUpperCase()}`;

/** The order number in an order page's path, or null. */
export function receiptOrder(path: string): string | null {
  const match = ORDER_PATH.exec(path);
  return match ? match[1].toUpperCase() : null;
}
