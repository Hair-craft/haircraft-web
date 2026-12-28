import { describe, expect, it } from "vitest";
import { aboutContent } from "@/content/about";
import { GUIDES } from "@/content/guides";
import { business, registration, sellerName, type Business } from "@/content/business";
import { faqGroups, homeFaqs } from "@/content/faq";
import { INFO_PAGES, LAST_UPDATED } from "@/content/pages";
import { privacyContent } from "@/content/privacy";
import { returnsContent } from "@/content/returns";
import { shippingContent } from "@/content/shipping";
import { termsContent } from "@/content/terms";
import { blockText, type Block, type InfoContent } from "@/content/types";
import { faqJsonLd } from "@/components/home/content";
import { deliveryAndReturns } from "@/components/product-page/content";
import {
  contactMethods,
  displayPhone,
  telHref,
  whatsappChatHref,
  whatsappHref,
} from "@/lib/info/contact";
import {
  cashOnDeliveryLine,
  deliveryLine,
  deliveryShort,
  paymentWindowLine,
  type ShopPolicies,
} from "@/lib/info/policies";
import { parseRich, plainText } from "@/lib/info/rich-text";

const policies = (over: Partial<ShopPolicies> = {}): ShopPolicies => ({
  currency: "INR",
  shippingFee: "99.00",
  freeShippingThreshold: "1999.00",
  gstRatePercent: 18,
  paymentWindowMinutes: 30,
  cashOnDelivery: { enabled: false, maxOrderAmount: null },
  ...over,
});

describe("policy wording from the API's settings", () => {
  it("states the delivery charge and the free-delivery minimum", () => {
    expect(deliveryLine(policies())).toBe(
      "Delivery is free on orders of ₹1,999 or more; below that it costs ₹99.",
    );
    expect(deliveryShort(policies())).toBe("Free delivery on ₹1,999 and above");
  });

  it("says delivery is always free when the charge or the minimum is 0", () => {
    expect(deliveryLine(policies({ freeShippingThreshold: "0.00" }))).toBe(
      "Delivery is free on every order.",
    );
    expect(deliveryShort(policies({ shippingFee: "0.00" }))).toBe("Free delivery on every order");
  });

  it("leaves numbers out when the API can't be reached", () => {
    expect(deliveryLine(null)).not.toMatch(/₹/);
    expect(deliveryShort(null)).toBe("Delivery charge shown at checkout");
  });

  it("mentions cash on delivery only when it's on", () => {
    expect(cashOnDeliveryLine(policies())).toBeNull();
    expect(cashOnDeliveryLine(null)).toBeNull();
    expect(
      cashOnDeliveryLine(
        policies({ cashOnDelivery: { enabled: true, maxOrderAmount: "10000.00" } }),
      ),
    ).toBe("Cash on delivery is available for orders up to ₹10,000.");
  });

  it("sets no time to pay: closing the payment window cancels (owner, 2026-11-20)", () => {
    expect(paymentWindowLine()).toMatch(/close the payment window without paying/);
    expect(paymentWindowLine()).not.toMatch(/\d|minute|hour/);
  });

  it("Shipping follows the settings, and shows cash on delivery only when it's on", () => {
    const text = (c: InfoContent) => JSON.stringify(c);
    expect(text(shippingContent(policies()))).toMatch(/₹1,999/);
    // Said plainly when it's off (owner, 2026-12-17).
    expect(text(shippingContent(policies()))).toMatch(/Cash on delivery isn't available/);
    expect(text(shippingContent(policies()))).not.toMatch(/Cash on delivery is available/);
    expect(
      text(
        shippingContent(policies({ cashOnDelivery: { enabled: true, maxOrderAmount: "5000.00" } })),
      ),
    ).toMatch(/Cash on delivery is available for orders up to ₹5,000/);
  });
});

describe("rich text", () => {
  it("reads bold and links", () => {
    expect(parseRich("See **this** and [Returns](/returns#damaged).")).toEqual([
      { kind: "text", text: "See " },
      { kind: "bold", text: "this" },
      { kind: "text", text: " and " },
      { kind: "link", text: "Returns", href: "/returns#damaged", external: false },
      { kind: "text", text: "." },
    ]);
  });

  it("marks https links as external and refuses unsafe ones", () => {
    expect(parseRich("[Razorpay](https://razorpay.com)")[0]).toMatchObject({ external: true });
    expect(parseRich("[x](javascript:alert(1))")).toEqual([
      { kind: "text", text: "x" },
      { kind: "text", text: ")" },
    ]);
    expect(parseRich("[x](//evil.example)")).toEqual([{ kind: "text", text: "x" }]);
  });

  it("gives plain text for search engines", () => {
    expect(plainText("**Free** [delivery](/shipping)")).toBe("Free delivery");
  });
});

describe("contact details", () => {
  const base: Business = { ...business, phone: null, whatsapp: null, whatsappChat: null };

  it("uses the WhatsApp chat link when there is one, else the number", () => {
    const chat = contactMethods({ ...base, whatsappChat: "https://wa.me/message/ABC123" });
    expect(chat.at(-1)).toEqual({
      kind: "whatsapp",
      label: "WhatsApp",
      value: "Chat with us",
      href: "https://wa.me/message/ABC123",
      external: true,
    });
    expect(whatsappChatHref({ whatsapp: "9876543210", whatsappChat: null })).toBe(
      "https://wa.me/919876543210",
    );
    // Only WhatsApp's own addresses are used as chat links.
    expect(whatsappChatHref({ whatsapp: null, whatsappChat: "https://example.com/wa" })).toBeNull();
    expect(business.whatsappChat).toBe("https://wa.me/message/5EXU5MQ2N5Y3B1");
  });

  it("formats Indian numbers and builds call and WhatsApp links", () => {
    expect(displayPhone("+919876543210")).toBe("+91 98765 43210");
    expect(displayPhone("9876543210")).toBe("98765 43210");
    expect(telHref("98765 43210")).toBe("tel:+919876543210");
    expect(whatsappHref("+91 98765-43210")).toBe("https://wa.me/919876543210");
  });

  it("shows only the ways to reach us that are filled in", () => {
    expect(contactMethods(base).map((m) => m.kind)).toEqual(["email"]);
    const all = contactMethods({ ...base, phone: "+919876543210", whatsapp: "+919876543210" });
    expect(all.map((m) => [m.kind, m.href, m.external])).toEqual([
      ["email", `mailto:${business.email}`, false],
      ["phone", "tel:+919876543210", false],
      ["whatsapp", "https://wa.me/919876543210", true],
    ]);
  });

  it("names the seller, with the legal name when it differs", () => {
    expect(sellerName({ ...base, legalName: null })).toBe("Hair Craft");
    expect(sellerName({ ...base, legalName: "Hair Craft Private Limited" })).toBe(
      "Hair Craft (Hair Craft Private Limited)",
    );
  });
});

describe("the pages' text", () => {
  const pages: InfoContent[] = [
    shippingContent(policies()),
    returnsContent,
    aboutContent,
    privacyContent(),
    termsContent(policies()),
  ];
  const strings = (blocks: Block[]) => blocks.flatMap(blockText);
  const everything = [
    ...pages.flatMap((p) => [p.intro, ...p.sections.flatMap((s) => strings(s.blocks))]),
    ...faqGroups(policies()).flatMap((g) => g.faqs.map((f) => f.answer)),
    ...homeFaqs.map((f) => f.answer),
    ...deliveryAndReturns,
  ];
  const known = new Set<string>([
    ...INFO_PAGES.map((p) => p.href),
    "/shop",
    "/account",
    "/account/orders",
    "/guides",
    ...GUIDES.map((g) => `/guides/${g.slug}`),
  ]);

  it("every link inside the shop goes to a page that exists", () => {
    const links = everything.flatMap((s) =>
      parseRich(s).flatMap((p) => (p.kind === "link" && p.href.startsWith("/") ? [p.href] : [])),
    );
    expect(links.length).toBeGreaterThan(10);
    for (const href of links) expect(known).toContain(href.split("#")[0]);
  });

  it("section addresses are unique on each page", () => {
    for (const page of pages) {
      const ids = page.sections.map((s) => s.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("every page has a last-updated date", () => {
    for (const page of INFO_PAGES) expect(LAST_UPDATED[page.slug]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("the full FAQ is grouped and described for search engines without marks", () => {
    const groups = faqGroups(policies());
    expect(groups.map((g) => g.id)).toEqual(["ordering", "delivery", "returns", "hair"]);
    const data = faqJsonLd(groups.flatMap((g) => g.faqs));
    expect(JSON.stringify(data)).not.toMatch(/\]\(|\*\*/);
  });

  it("the terms and privacy policy point to the complaints contact", () => {
    const contact = business.grievanceOfficer ?? business.complaints;
    expect(JSON.stringify(privacyContent())).toContain(contact.email);
    expect(JSON.stringify(termsContent(null))).toContain("/contact#grievance");
  });

  // Merchant Center review (owner, 2026-12-17).
  it("names the legal seller, and never claims an officer who isn't appointed", () => {
    expect(business.legalName).toBe("House of Jana Ventures Pvt. Ltd.");
    if (!business.grievanceOfficer)
      expect(JSON.stringify([privacyContent(), termsContent(null)])).not.toMatch(
        /grievance officer/i,
      );
  });

  // Owner, 2026-12-18: "Pvt. Ltd." for customers; the full registered name only beside the CIN.
  it("writes the company as Pvt. Ltd., keeping the registered name with the CIN", () => {
    const pages = JSON.stringify([privacyContent(), termsContent(null), aboutContent]);
    expect(pages).toContain("House of Jana Ventures Pvt. Ltd.");
    const terms = JSON.stringify(termsContent(null));
    expect(terms).toContain(
      "registered as House of Jana Ventures Private Limited, CIN U32904WB2024PTC273691",
    );
    // Nowhere else.
    expect(pages.split("Private Limited")).toHaveLength(2);
    expect(registration({ ...business, registeredName: business.legalName })).toBe(
      `CIN ${business.cin}`,
    );
    expect(registration({ ...business, cin: null })).toBeNull();
  });

  it("the privacy policy lists the tools that really run, and no longer Cloudinary", () => {
    const text = JSON.stringify(privacyContent());
    for (const name of [
      "Google Tag Manager",
      "Meta Pixel",
      "Razorpay",
      "Amazon Web Services",
      "Cloudflare",
    ])
      expect(text).toContain(name);
    expect(text).not.toContain("Cloudinary");
    expect(text).not.toMatch(/don't use advertising or tracking cookies/);
  });

  it("returns: remedies for defective items, no blanket 'no refunds', no forced alternative", () => {
    const text = JSON.stringify(returnsContent);
    expect(text).toContain("full refund");
    expect(text).not.toMatch(/No returns or refunds after delivery/);
    expect(text).toMatch(/never have to accept a different product or store credit/);
  });
});

describe("company name ending in a full stop (launch audit, 2026-12-19)", () => {
  it("never doubles the full stop after Pvt. Ltd.", async () => {
    const { endSentence } = await import("@/content/business");
    expect(endSentence("House of Jana Ventures Pvt. Ltd.")).toBe(
      "House of Jana Ventures Pvt. Ltd.",
    );
    expect(endSentence("Hair Craft")).toBe("Hair Craft.");
    const { llmsText } = await import("@/lib/seo/llms");
    const text = llmsText({
      siteUrl: "https://shop.haircraft.in",
      description: "Human hair in India.",
      categories: [],
      guides: [],
      infoPages: [],
    });
    expect(text).toContain(`It is run by ${business.legalName}`);
    expect(text).not.toMatch(/Ltd\.\./);
  });
});

describe("guest checkout wording (launch audit, 2026-12-19)", () => {
  it("the FAQ and Terms no longer say an account is needed to order", async () => {
    const { faqGroups } = await import("@/content/faq");
    const all = JSON.stringify(faqGroups(null));
    expect(all).toContain("You can check out as a guest with your phone number through Razorpay");
    expect(all).not.toContain("you sign in or create an account at checkout");
    const { termsContent } = await import("@/content/terms");
    const terms = JSON.stringify(termsContent(null));
    expect(terms).toContain("You can order as a guest or with an account.");
    expect(terms).not.toContain("You need an account to place an order");
  });
});
