import { business, sellerName } from "./business";
import type { InfoContent } from "./types";

/**
 * DRAFT — FOR A QUALIFIED (LEGAL) REVIEW BEFORE LAUNCH. Written from what the
 * shop really collects and who it shares data with, following the Digital
 * Personal Data Protection Act 2023 and the Consumer Protection (E-Commerce)
 * Rules 2020. It is not legal advice.
 */
export function privacyContent(): InfoContent {
  const seller = sellerName();
  return {
    intro: `This policy explains what personal data ${seller} collects when you use this website, why, who we share it with, and the choices you have. We collect only what we need to sell and deliver your order and look after your account.`,
    sections: [
      {
        id: "who",
        heading: "Who we are",
        blocks: [
          `This website is run by ${seller}${business.address ? `, ${business.address.join(", ")}` : ""}. We decide how your personal data is used (we are the "data fiduciary"). You can reach us at [${business.email}](mailto:${business.email}).`,
        ],
      },
      {
        id: "collect",
        heading: "What we collect",
        blocks: [
          {
            list: [
              "**Your account:** your name, email address, phone number (if you give it) and a securely scrambled form of your password (we can't read it). If you sign in with Google, Google tells us your name and email address.",
              "**Delivery addresses:** the names, phone numbers and addresses you save.",
              "**Your orders:** what you bought, prices, payment status, delivery and tracking, and any cancellations, returns, exchanges or refunds.",
              "**Payments:** Razorpay handles your payment. We receive only a payment reference and its status; we never see or keep your card, UPI or bank details. If we ever refund you by bank transfer, we keep the account details you give us for that refund.",
              "**Requests and messages:** what you send us through the request form, email, phone or WhatsApp, including photos and videos of an item.",
              "**Your bag and wishlist:** the products you add.",
              "**Reviews:** the stars, words and photos you post, shown with your first name and the first letter of your surname.",
              "**Technical data:** your IP address, browser and device type, kept in our security logs to protect accounts (for example, to stop repeated sign-in attempts).",
              "**How you use the website (only with your consent):** the pages you visit, the products you view and add to your bag, and purchases, collected by analytics and advertising tools; see [Cookies and similar technologies](#cookies).",
            ],
          },
        ],
      },
      {
        id: "why",
        heading: "Why we use it",
        blocks: [
          {
            list: [
              "to create and look after your account and keep it secure",
              "to take payment for, pack, deliver, cancel, exchange or refund your orders",
              "to contact you about your orders and answer your requests and complaints",
              "to show your reviews, after we've checked them",
              "with your consent, to understand how the website is used and improve it (analytics)",
              "with your consent, to measure our advertising and show our ads to people likely to be interested (advertising)",
              "to meet our legal duties, such as tax and accounting records",
            ],
          },
          "We use your data because we need it to fulfil your order, because the law requires it, or with your consent (for analytics and advertising, given in the cookie banner). We don't sell your data, and we don't send marketing messages unless you've asked for them.",
        ],
      },
      {
        id: "share",
        heading: "Who we share it with",
        blocks: [
          "Only with the services that help us run the shop, and only what they need:",
          {
            list: [
              "**Razorpay**, to take and refund payments",
              "**our courier partners**, who receive your name, phone number and delivery address to deliver your order or collect a return",
              "**Amazon Web Services (AWS)**, which hosts the website, its database and the photos and videos stored with it (product and review photos, and files you send with a request)",
              "**Cloudflare**, which connects visitors to the website and protects it from attacks",
              "**Google Workspace**, which sends our emails (order updates, sign-in codes and replies to your requests)",
              "**Google** (Tag Manager and Analytics), only if you accept analytics cookies",
              "**Meta** (Facebook and Instagram), only if you accept all cookies; see below",
            ],
          },
          "Some of these services store or process data outside India (our servers are in AWS's Sydney, Australia region). We choose providers that protect data with strong security and contracts, and we transfer data only as Indian law allows.",
          "We may also share data when the law requires it, for example with tax authorities or in answer to a valid legal request.",
        ],
      },
      {
        id: "cookies",
        heading: "Cookies and similar technologies",
        blocks: [
          "When you first visit, we ask you to choose **Accept all**, **Analytics only** or **Reject all**. You can change your choice at any time with **Cookie settings** at the bottom of every page. Until you choose, and if you reject, only the essential cookies below are used.",
          "**Essential cookies** (always on, the shop doesn't work without them):",
          {
            list: [
              "**hc_at, hc_rt:** keep you signed in (removed when you sign out)",
              "**hc_who:** shows your first name in the menu while you're signed in",
              "**hc_cart, hc_count:** remember your bag and the number of items in it",
              "**hc_wish, hc_save:** show your wishlist count, and save an item you chose before signing in",
              '**hc_flash:** shows a one-time message, such as "Order cancelled"',
              "**hc_consent:** remembers your cookie choice for up to a year",
            ],
          },
          "**Analytics cookies** (with **Analytics only** or **Accept all**): Google Tag Manager and Google Analytics count visits and see which pages and products are popular, using cookies such as **_ga**. Google's advertising signals stay off unless you accept all.",
          "**Advertising and measurement cookies** (only with **Accept all**): the **Meta Pixel** records the pages you view, products you add to your bag and purchases, using cookies such as **_fbp** and **_fbc**, so we can measure our Facebook and Instagram ads and show them to people likely to be interested. When you've accepted all cookies and place an order, our server may also send Meta the purchase with your email address, phone number, name and customer number in a scrambled (hashed) form, so Meta can match it to the right person without us sending them in plain text. Without your consent, none of this is sent.",
          "We use Google Consent Mode: Google's tags are told your choice (analytics storage, ad storage, ad user data and ad personalisation are all off until you agree).",
          "To withdraw your consent, open **Cookie settings** and choose **Reject all** (or **Analytics only**). We stop the tools that need consent at once and ask Meta to treat you as not consenting; you can also clear the cookies in your browser.",
        ],
      },
      {
        id: "keep",
        heading: "How long we keep it",
        blocks: [
          "We keep your account data while your account is open. Order, payment and invoice records are kept for as long as tax and accounting laws require (usually 8 years), even if you close your account. Requests and the files sent with them are kept while we handle them and for as long as we may need them for a dispute. Security logs are kept for a limited time and then deleted. Analytics and advertising data is kept by Google and Meta under their own retention settings.",
        ],
      },
      {
        id: "rights",
        heading: "Your rights",
        blocks: [
          "You can see and correct your name, phone number, addresses and password at any time in [My account](/account). You can also ask us to:",
          {
            list: [
              "give you a summary of the personal data we hold about you",
              "correct or complete it",
              "delete your account and data (except records the law makes us keep)",
              "withdraw your consent (we may then be unable to take orders from you)",
            ],
          },
          `Write to [${business.email}](mailto:${business.email}); we'll reply within 30 days. You can also name someone to act for you if you are unable to.`,
        ],
      },
      {
        id: "security",
        heading: "Keeping it safe",
        blocks: [
          "Your data travels over encrypted connections, passwords are stored scrambled, and staff can only see what their job needs. If a data breach ever affects you, we'll tell you and the authorities as the law requires.",
        ],
      },
      {
        id: "grievance",
        heading: "Questions and complaints",
        blocks: [
          business.grievanceOfficer
            ? `Our grievance officer, ${business.grievanceOfficer.name} (${business.grievanceOfficer.designation}), handles questions and complaints about your data: [${business.grievanceOfficer.email}](mailto:${business.grievanceOfficer.email}). We acknowledge complaints within 48 hours and aim to resolve them within one month. If you're not satisfied with our answer, you may complain to the Data Protection Board of India.`
            : `Send questions and complaints about your data to [${business.complaints.email}](mailto:${business.complaints.email}) (see [Complaints](/contact#grievance)). We acknowledge complaints within 48 hours and aim to resolve them within one month. If you're not satisfied with our answer, you may complain to the Data Protection Board of India.`,
        ],
      },
      {
        id: "changes",
        heading: "Changes to this policy",
        blocks: [
          "If we change this policy, we'll update the date at the top of this page, and tell you by email if the change is important.",
        ],
      },
    ],
  };
}
