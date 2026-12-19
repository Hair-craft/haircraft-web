import {
  cashOnDeliveryLine,
  deliveryLine,
  paymentWindowLine,
  type ShopPolicies,
} from "@/lib/info/policies";
import { RETURNS_POLICY_NAME, returnRules as r } from "./returns-rules";

/**
 * DRAFT — OWNER TO CONFIRM: every question and answer. Answers may use
 * `**bold**` and `[links](/path)`. The delivery and payment answers take their
 * numbers from the API's settings, so they match checkout.
 */
export interface Faq {
  question: string;
  answer: string;
}

export interface FaqGroup {
  id: string;
  heading: string;
  faqs: Faq[];
}

const care: Faq[] = [
  {
    question: "How do I choose the right length and shade?",
    answer:
      "Pick a length a little longer than your own hair for a seamless blend, and a shade that matches the middle and ends of your hair. Each product lists its lengths, colours and textures. If you're unsure, [send us a photo of your hair](/contact) and we'll suggest a match before you order. More in our [guide to choosing hair extensions](/guides/how-to-choose-hair-extensions).",
  },
  {
    question: "Is it real human hair?",
    answer:
      "Yes. Our extensions, wigs and ponytails are made from human hair, so they look, feel and move like your own, and can be washed and styled.",
  },
  {
    question: "How do I care for human hair extensions?",
    answer:
      "Wash them gently with a sulphate-free shampoo and conditioner, let them air-dry or use low heat, and brush from the ends upwards. Use a heat protectant before styling, and store clip-ins and wigs dry and untangled.",
  },
  {
    question: "How long do hair extensions last?",
    answer:
      "With good care, human hair extensions can be worn for many months. How long exactly depends on how often you wear, wash and heat-style them. Tape-ins are usually re-applied every 6–8 weeks.",
  },
  {
    question: "Can I colour, curl or straighten them?",
    answer:
      "Yes. Because it is real human hair, you can style it with heat tools, and a professional colourist can tone or darken it. Lightening isn't recommended, as it weakens the hair. Hair that has been coloured or styled can't be returned for a change of mind.",
  },
];

/** Questions about delivery, payment and returns use the shop's live rules. */
export function faqGroups(policies: ShopPolicies | null): FaqGroup[] {
  const cod = cashOnDeliveryLine(policies);
  return [
    {
      id: "ordering",
      heading: "Ordering and payment",
      faqs: [
        {
          question: "How can I pay?",
          answer: `Online by UPI, card, net banking or wallet, through Razorpay's secure payment window. ${cod ?? "Cash on delivery isn't available at the moment."} We never see or keep your card details.`,
        },
        {
          question: "Do prices include GST?",
          answer:
            "Yes. Every price is in Indian rupees and includes applicable GST. Any delivery charge is shown in your bag and at checkout before you pay, and nothing is added afterwards.",
        },
        {
          question: "My payment failed. Was I charged?",
          answer: `${paymentWindowLine()} If money left your account for an order that was cancelled, it's returned automatically by your bank or Razorpay, usually within ${r.refundWorkingDays} working days.`,
        },
        {
          question: "Do I need an account to order?",
          answer:
            // Guest checkout through Razorpay Magic Checkout is live (launch audit, 2026-12-19).
            "No. You can check out as a guest with your phone number through Razorpay. With an account (sign in with the same email you used at checkout), your orders, addresses and tracking stay in one place.",
        },
      ],
    },
    {
      id: "delivery",
      heading: "Delivery",
      faqs: [
        {
          question: "How much does delivery cost?",
          answer: `${deliveryLine(policies)} Free delivery is counted on your order total after any discount. See [Shipping and delivery](/shipping) for details.`,
        },
        {
          question: "How long does delivery take?",
          answer: `Most orders arrive within ${r.totalDeliveryDays} business days: we pack them within ${r.dispatchWorkingDays} business days and the courier takes ${r.deliveryWorkingDays} more, depending on your PIN code. You can follow your order in [My orders](/account/orders).`,
        },
        {
          question: "Do you deliver outside India?",
          answer: "Not at the moment; we deliver to addresses across India.",
        },
      ],
    },
    {
      id: "returns",
      heading: "Cancellations, returns and refunds",
      faqs: [
        {
          question: "Can I cancel my order?",
          answer:
            "Yes, until it ships: open it in [My orders](/account/orders) and choose Cancel order. If you paid online, you're refunded in full.",
        },
        {
          question: "Can I return or exchange my order?",
          answer: `We don't accept returns for a change of mind (for example a shade or length you no longer want), because hair is a personal-care product. If an item arrives defective, damaged, wrong or not as described, we collect it free of charge and replace it or refund you, as you prefer. Please tell us within ${r.reportDays} days of delivery. See our [${RETURNS_POLICY_NAME}](/returns).`,
        },
        {
          question: "My order arrived defective or wrong. What do I do?",
          answer: `Send us a request from the [Contact us](/contact#request) page within ${r.reportDays} days of delivery, with your order number, photos and a short video, and keep the item as it arrived. We arrange a free pickup, check it, and send a replacement or refund you within ${r.inspectedRefundWorkingDays} working days of the check, as you prefer. [Here's how](/returns#how).`,
        },
        {
          question: "When will I get my refund for a cancelled order?",
          answer: `If you cancel before your order ships, the refund goes back to the way you paid within ${r.refundWorkingDays} working days; your bank may take a few more days to show it.`,
        },
      ],
    },
    { id: "hair", heading: "Choosing and caring for your hair", faqs: care },
  ];
}

/** The home page's short list (with "See all questions" below it). */
export const homeFaqs: Faq[] = [
  care[2],
  care[3],
  care[4],
  care[0],
  {
    question: "How long does delivery take?",
    answer: `We deliver across India with tracking, and most orders arrive within ${r.totalDeliveryDays} business days (packed within ${r.dispatchWorkingDays}, then ${r.deliveryWorkingDays} with the courier). See [Shipping and delivery](/shipping).`,
  },
  {
    question: "Can I return or exchange my order?",
    answer: `No returns for a change of mind (hygiene), but if an item arrives defective, damaged or wrong, we collect it free and replace it or refund you. Please tell us within ${r.reportDays} days of delivery. [See the policy](/returns).`,
  },
];
