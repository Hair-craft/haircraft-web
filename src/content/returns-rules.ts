/**
 * The returns, refund and delivery rules (owner, 2026-12-17, for Merchant
 * Center): no returns for a change of mind (hygiene); defective, damaged,
 * wrong or misdescribed items are collected free and replaced or refunded,
 * as the customer prefers; cancelling before shipping is refunded in full.
 * Delivery: packed in 1–2 business days, courier 4–6, so 5–8 in total.
 * Kept here so the policy pages, FAQ, product page, bag, checkout and the
 * structured data say the same thing; change a number here and all follow.
 */
export const returnRules = {
  /**
   * Please report a defective, damaged or wrong item within this many days of
   * delivery. A guide for quick handling, not a limit on legal rights.
   */
  reportDays: 4,
  /** Cancelled orders are refunded to the way the customer paid within this many working days. */
  refundWorkingDays: "5–7",
  /** Approved returns are refunded within this many working days after the item is inspected. */
  inspectedRefundWorkingDays: "5–7",
  /** How soon orders are packed and handed to the courier (business days). */
  dispatchWorkingDays: "1–2",
  /** Courier transit after dispatch (business days). */
  deliveryWorkingDays: "4–6",
  /** Total from order to delivery (business days): dispatch + transit. */
  totalDeliveryDays: "5–8",
} as const;

/** The returns page's name (owner, 2026-12-17). */
export const RETURNS_POLICY_NAME = "Return, Refund, Exchange & Cancellation Policy";
