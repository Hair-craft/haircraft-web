import { business } from "./business";
import { returnRules as r } from "./returns-rules";
import type { InfoContent } from "./types";

/**
 * DRAFT — FOR MANAGEMENT AND LEGAL APPROVAL BEFORE PUBLISHING (owner,
 * 2026-12-17, Merchant Center review). Return, refund, exchange and
 * cancellation policy: no returns for a change of mind (hygiene); a free
 * pickup and a replacement or refund, as the customer prefers, for items that
 * arrive defective, damaged, wrong or not as described; full refund for
 * orders cancelled before they ship. Written with Rule 7 of the Consumer
 * Protection (E-Commerce) Rules 2020 in mind. Not legal advice.
 */
export const returnsContent: InfoContent = {
  intro:
    "Hair is a personal-care product, so we can't take it back if you simply change your mind. But if anything arrives defective, damaged, wrong or not as described, we collect it free of charge and replace it or refund you, as you prefer.",
  summary: [
    "Cancel any time before it ships, with a full refund",
    "Defective, damaged or wrong? Free pickup, then a replacement or refund",
    "No returns for a change of mind (hygiene)",
  ],
  sections: [
    {
      id: "exchange",
      heading: "Defective, damaged, wrong or not as described",
      blocks: [
        "If an item arrives **defective**, **damaged**, is **not what you ordered**, or is **materially different from its description** on our website, you can choose:",
        {
          list: [
            "a **replacement** of the same item (if it's in stock), or",
            "an **exchange** for another size, shade or product (paying or being refunded any difference), or",
            "a **full refund**.",
          ],
        },
        "If a replacement isn't available, we refund you in full; you never have to accept a different product or store credit instead of a refund you're entitled to.",
        `Please tell us within **${r.reportDays} days of delivery**, so we can check the problem while it's fresh and sort it out with the courier. This is a request to help us act quickly; it doesn't take away any right you have under consumer protection law, and we'll still look at a genuine problem reported later.`,
      ],
    },
    {
      id: "how",
      heading: "How to report a problem",
      blocks: [
        {
          list: [
            "Send us a request from the [Contact us](/contact#request) page (or the support button on any page), or email or call us (details on the [Contact us](/contact) page).",
            "Include your **order number** and a short description of the problem.",
            "Add at least **3 clear photos** and **1 short video** of the item showing the problem, and a photo of the packaging. If you can't take a video, tell us in your message and we'll find another way to check it. Please keep the item as it arrived: don't wear, wash, cut, colour or style it.",
            "You'll get a request number (HC-R-…) so you can follow it up.",
          ],
        },
        "We reply within one working day. If we need to see the item, we arrange a **free pickup** from your address through our courier partner; you don't pay anything to send it back. We inspect it when it reaches us and tell you the outcome.",
      ],
    },
    {
      id: "refunds",
      heading: "Refunds",
      blocks: [
        `Once a return is approved, we refund the full amount you paid for the item, including any delivery charge for that order, within **${r.inspectedRefundWorkingDays} working days** of inspecting it.`,
        "Online payments (UPI, card, net banking or wallet) are refunded to the same account or card through Razorpay. Your bank may take a few more days to show it.",
        "If an order was ever paid in cash on delivery, we refund it by UPI or bank transfer to an account you give us.",
      ],
    },
    {
      id: "no-returns",
      heading: "Change of mind",
      blocks: [
        "Because hair is worn close to the skin, we don't accept returns or give refunds for a change of mind or personal preference, including a shade, length or texture you chose that matches your order and its description on our website. If you're unsure what to choose, [ask us before you buy](/contact): we're happy to help you pick.",
        "For the same hygiene reasons, hair that has been worn, washed, cut, coloured, heat-styled or treated, and wigs tried on without their protective cap, can't be returned or exchanged unless the problem was there when it arrived. This never limits your remedies for an item that was defective, damaged, wrong or not as described.",
        "Hair accessories (such as clips and scrunchies) can be returned for a defect under the same terms; they can't be returned for a change of mind once used or taken out of their packaging.",
      ],
    },
    {
      id: "late",
      heading: "Late deliveries",
      blocks: [
        `Most orders arrive within ${r.totalDeliveryDays} business days. If your order is very late, or tracking hasn't moved for several days, [contact us](/contact): we'll chase the courier, and if it can't be delivered or you no longer want it because of the delay, we'll refund you in full.`,
      ],
    },
    {
      id: "cancel",
      heading: "Cancelling an order",
      blocks: [
        "You can cancel an order yourself until it ships: open it in [My orders](/account/orders) and choose **Cancel order**.",
        `If you paid online, the full amount goes back to the way you paid (UPI, card, net banking or wallet) within **${r.refundWorkingDays} working days**. Your bank may take a few more days to show it.`,
        "Once an order has shipped, it can't be cancelled; if there's a problem with it when it arrives, the sections above apply.",
      ],
    },
    {
      id: "help",
      heading: "Questions and complaints",
      blocks: [
        `[Contact us](/contact) or email [${business.email}](mailto:${business.email}) with your order number. Complaints are acknowledged within 48 hours and we aim to resolve them within one month; see [Complaints](/contact#grievance).`,
      ],
    },
  ],
};
