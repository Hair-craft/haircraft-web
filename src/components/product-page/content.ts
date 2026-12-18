import { returnRules as r } from "@/content/returns-rules";
import { formatPrice } from "@/lib/format";

/**
 * The delivery and exchange note, short and linked to the full policies. No
 * longer a tab on the product page (owner, 2026-11-06); kept for the tests
 * that check its wording matches the policies. The numbers come from the same rules as the returns
 * policy page (`src/content/returns-rules.ts`).
 */
export const deliveryAndReturns: string[] = [
  `Delivered across India with tracking in ${r.totalDeliveryDays} business days. The delivery charge for your order is shown in your bag. [Shipping details](/shipping)`,
  `Defective, damaged or wrong items are collected free and replaced or refunded. No returns for a change of mind. [Return & refund policy](/returns)`,
];

/**
 * The three promises under the product photos (the shop's real ones). Accessories
 * (combs, wig caps…) aren't hair, so they get "Checked by hand" instead (2026-12-05).
 */
export function productPromises(hair = true) {
  return [
    hair
      ? { title: "100% human hair", text: "Style, curl and colour" }
      : { title: "Checked by hand", text: "Before it leaves us" },
    { title: "Secure payments", text: "UPI, cards & net banking" },
    { title: "Defective or wrong?", text: "Free pickup, replaced or refunded" },
  ];
}

/** The short delivery lines under Add to bag. */
export function deliveryPoints(freeShippingThreshold: string | null): string[] {
  const shipping =
    freeShippingThreshold === null
      ? "Tracked delivery across India"
      : Number(freeShippingThreshold) === 0
        ? "Free delivery on every order"
        : `Free delivery on orders of ${formatPrice(freeShippingThreshold)} and above`;
  return [
    shipping,
    `Delivered in ${r.totalDeliveryDays} business days`,
    "Defective or wrong items: free pickup and a replacement or refund",
  ];
}
