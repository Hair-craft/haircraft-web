import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { siteAlt, siteWords } = await import("@/lib/api/site-texts");

describe("site words (owner, 2026-12-08)", () => {
  const texts = {
    sections: { compare: { heading: "Real results", line: "  " } },
    descriptions: { "hero-stylist-phone": "A stylist with a hair piece", story: "" },
  };

  it("uses saved words, else the shop's own (blank counts as none)", () => {
    expect(siteWords(texts, "compare", "heading", "See the difference")).toBe("Real results");
    expect(siteWords(texts, "compare", "line", "Built-in")).toBe("Built-in");
    expect(siteWords(texts, "story", "heading", "Built-in")).toBe("Built-in");
  });

  it("takes the first description of a picture's slots, else the shop's own", () => {
    expect(siteAlt(texts, ["hero-stylist-desktop", "hero-stylist-phone"], "x")).toBe(
      "A stylist with a hair piece",
    );
    expect(siteAlt(texts, "story", "Built-in")).toBe("Built-in");
  });
});
