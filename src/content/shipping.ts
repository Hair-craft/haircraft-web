import {
  cashOnDeliveryLine,
  deliveryLine,
  deliveryShort,
  type ShopPolicies,
} from "@/lib/info/policies";
import { returnRules as r } from "./returns-rules";
import type { InfoContent } from "./types";

/**
 * Shipping and delivery (owner, 2026-12-17): packed in 1–2 business days,
 * courier 4–6, so 5–8 in total. The delivery charge, the free-delivery
 * threshold and cash on delivery come from the API's settings (B15), so they
 * always match the bag and checkout.
 */
export function shippingContent(policies: ShopPolicies | null): InfoContent {
  const cod = cashOnDeliveryLine(policies);
  return {
    intro: `We deliver across India with tracking. Most orders arrive within ${r.totalDeliveryDays} business days of ordering, and every order is checked by hand before it leaves us.`,
    summary: [
      deliveryShort(policies),
      `Delivered in ${r.totalDeliveryDays} business days`,
      "Tracked to your door",
    ],
    sections: [
      {
        id: "charges",
        heading: "Delivery charges",
        blocks: [
          deliveryLine(policies),
          "The free-delivery amount is counted on your order total after any discount. The exact charge for your order is shown in your bag and at checkout before you pay, and nothing is added afterwards.",
        ],
      },
      {
        id: "times",
        heading: "When your order arrives",
        blocks: [
          `The estimated total delivery time is **${r.totalDeliveryDays} business days** (Monday to Saturday, not public holidays), counting from your order:`,
          {
            list: [
              `**Processing and packing:** ${r.dispatchWorkingDays} business days after your payment is confirmed`,
              `**Courier transit:** ${r.deliveryWorkingDays} business days, depending on where you are`,
            ],
          },
          "Remote PIN codes, public holidays, bad weather or other events outside our control can make delivery take longer. If we expect your order to be noticeably late, we'll tell you.",
        ],
      },
      {
        id: "where",
        heading: "Where we deliver",
        blocks: [
          "We deliver to addresses across India. If our courier can't reach your PIN code, we'll contact you before your order ships and refund you in full if you'd like.",
          "If a parcel can't be delivered (for example the address is incomplete or no one is available after the courier's attempts) and it comes back to us, we'll contact you to send it again or refund you.",
          "We don't ship outside India at the moment.",
        ],
      },
      {
        id: "tracking",
        heading: "Tracking your order",
        blocks: [
          "When your order is shipped, its tracking details appear in [My orders](/account/orders). You can follow it there from our door to yours.",
        ],
      },
      {
        id: "payment",
        heading: "Paying for your order",
        blocks: [
          "Pay securely online by UPI, card, net banking or wallet through Razorpay. We never see or keep your card details.",
          cod ?? "Cash on delivery isn't available at the moment.",
        ],
      },
      {
        id: "problems",
        heading: "If something goes wrong",
        blocks: [
          "If your parcel is late, looks damaged or opened when it arrives, or tracking hasn't moved for a few days, [contact us](/contact) and we'll sort it out with the courier.",
          `If an item arrives defective, damaged or isn't what you ordered, please tell us within ${r.reportDays} days of delivery: we collect it free and replace it or refund you, as you prefer. See our [Return, Refund, Exchange & Cancellation Policy](/returns#exchange).`,
        ],
      },
    ],
  };
}
