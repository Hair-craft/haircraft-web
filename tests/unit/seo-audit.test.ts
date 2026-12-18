import { describe, expect, it } from "vitest";
import { indexNowKey } from "@/lib/seo/index-now";
import { llmsText } from "@/lib/seo/llms";
import { isRefinedView, isTrackingParam } from "@/lib/seo/params";

describe("tracking parameters on list pages (SEO audit, 2026-12-02)", () => {
  it("treats ad and campaign tags as the same page", () => {
    for (const key of ["utm_source", "utm_campaign", "fbclid", "gclid", "msclkid", "srsltid"])
      expect(isTrackingParam(key)).toBe(true);
    expect(isRefinedView({ utm_source: "ig", fbclid: "x", page: "2" })).toBe(false);
  });

  it("still treats filters and sorting as their own (noindex) views", () => {
    expect(isTrackingParam("color")).toBe(false);
    expect(isRefinedView({ sort: "price", utm_source: "ig" })).toBe(true);
    expect(isRefinedView({ color: "Black" })).toBe(true);
  });
});

describe("IndexNow key", () => {
  it("serves only a well-formed key", () => {
    expect(indexNowKey({ INDEXNOW_KEY: " a1b2c3d4e5f6 " })).toBe("a1b2c3d4e5f6");
    expect(indexNowKey({})).toBeNull();
    expect(indexNowKey({ INDEXNOW_KEY: "short" })).toBeNull();
    expect(indexNowKey({ INDEXNOW_KEY: "has spaces in it" })).toBeNull();
  });
});

describe("llms.txt", () => {
  it("maps the shop's categories, guides, policies and contact details", () => {
    const text = llmsText({
      siteUrl: "https://shop.haircraft.in",
      description: "Human hair in India.",
      categories: [{ name: "Wigs", slug: "wigs", description: "Full  wigs.\n" }],
      guides: [{ slug: "care", title: "Care", summary: "How to wash." }],
      infoPages: [{ label: "Shipping", href: "/shipping" }],
    });
    expect(text.startsWith("# Hair Craft\n\n> Human hair in India.")).toBe(true);
    expect(text).toContain("- [Wigs](https://shop.haircraft.in/shop/wigs): Full wigs.");
    expect(text).toContain("- [Care](https://shop.haircraft.in/guides/care): How to wash.");
    expect(text).toContain("- [Shipping](https://shop.haircraft.in/shipping)");
    expect(text).toContain("- Email: contact@haircraft.in");
    expect(text).toContain("- Instagram: https://www.instagram.com/hair.craftindia/");
  });
});
