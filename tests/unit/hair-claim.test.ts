import { describe, expect, it } from "vitest";
import type { Category } from "@/lib/api/types";
import type { ShopPolicies } from "@/lib/info/policies";
import { productPromises } from "@/components/product-page/content";
import { isAccessoryCategory, isAccessoryProduct } from "@/lib/seo/hair-claim";
import {
  categoryDescription,
  categoryTitle,
  humanHairName,
  productDescription,
  productTitle,
} from "@/lib/seo/titles";

// The live category tree's shape (5 Dec 2026), trimmed.
const cat = (name: string, slug: string, children: Category[] = []): Category => ({
  id: slug,
  name,
  slug,
  description: null,
  productCount: 1,
  children,
});
const TREE: Category[] = [
  cat("Wigs", "wigs", [cat("Mono Wig", "mono-wig")]),
  cat("Topper", "topper-slug", [cat("Hairline Topper", "hairline-topper")]),
  cat("Clip Ons", "hair-clip-ons", [
    cat("Hair Highlighter", "hair-highlighter"),
    cat("Claw Clip", "claw-clip"),
  ]),
  cat("Styling", "styling", [cat("Scrunchies", "scrunchies-2")]),
  cat("Hair Accessories", "accessories-slug", [
    cat("Hair Styling Tools", "hair-styling-tools"),
    cat("Comb", "comb"),
  ]),
];

const free: ShopPolicies = {
  currency: "INR",
  shippingFee: "0.00",
  freeShippingThreshold: "599.00",
  gstRatePercent: 18,
  paymentWindowMinutes: 120,
  cashOnDelivery: { enabled: false, maxOrderAmount: null },
};

describe("hair or accessory", () => {
  it("knows the accessories branch from the tree, whatever its slugs", () => {
    expect(isAccessoryCategory({ name: "Comb", slug: "comb" }, TREE)).toBe(true);
    expect(
      isAccessoryCategory({ name: "Hair Styling Tools", slug: "hair-styling-tools" }, TREE),
    ).toBe(true);
    expect(isAccessoryCategory({ name: "Hair Accessories", slug: "accessories-slug" }, TREE)).toBe(
      true,
    );
    for (const [name, slug] of [
      ["Wigs", "wigs"],
      ["Hairline Topper", "hairline-topper"],
      ["Hair Highlighter", "hair-highlighter"],
      ["Claw Clip", "claw-clip"],
      ["Styling", "styling"],
      ["Scrunchies", "scrunchies-2"],
    ])
      expect(isAccessoryCategory({ name, slug }, TREE), name).toBe(false);
  });

  it("works from the product's own category names when there is no tree (quick view)", () => {
    expect(isAccessoryProduct([{ name: "Comb", slug: "comb" }])).toBe(true);
    expect(isAccessoryProduct([{ name: "Hair Styling Tools", slug: "x" }])).toBe(true);
    expect(isAccessoryProduct([{ name: "Bangs", slug: "bangs" }])).toBe(false);
    expect(isAccessoryProduct([])).toBe(false);
  });

  it("a product also listed under a hair category stays hair", () => {
    expect(
      isAccessoryProduct(
        [
          { name: "Comb", slug: "comb" },
          { name: "Wigs", slug: "wigs" },
        ],
        TREE,
      ),
    ).toBe(false);
  });
});

describe("no human-hair claim on accessories (live examples, 5 Dec 2026)", () => {
  const comb = {
    name: "Professional Tail Comb",
    options: { lengths: ["22"], colors: ["Black"], textures: [], weights: [30], sizes: [] },
    description: "<p>The long, fine stainless steel tail creates clean, accurate partings.</p>",
    priceRange: { min: "269.00", max: "269.00" },
  };

  it("product title and description", () => {
    expect(productTitle(comb, { hair: false })).toBe("Professional Tail Comb — 22 inch");
    const text = productDescription(comb, free, { hair: false });
    expect(text).toBe(
      "The long, fine stainless steel tail creates clean, accurate partings. ₹269. Free delivery across India.",
    );
    expect(text).not.toMatch(/human hair|easy returns/i);
    expect(
      productDescription({ ...comb, priceRange: { min: "199.00", max: "829.00" } }, free, {
        hair: false,
      }),
    ).toContain("From ₹199.");
  });

  it("category title and description", () => {
    expect(categoryTitle("Comb", { hair: false })).toBe("Comb in India");
    expect(categoryTitle("Hair Accessories", { hair: false })).toBe("Hair Accessories in India");
    expect(categoryTitle("Hair Styling Tools", { hair: false })).toBe(
      "Hair Styling Tools in India",
    );
    const text = categoryDescription("Hair Styling Tools", null, free, { hair: false });
    expect(text).not.toMatch(/human hair|easy returns/i);
  });

  it("the promise under the photos", () => {
    expect(productPromises(false)[0]!.title).toBe("Checked by hand");
    expect(productPromises(true)[0]!.title).toBe("100% human hair");
  });
});

describe("hair pages keep the claim, without doubling 'Hair'", () => {
  it.each([
    ["Wigs", "Human Hair Wigs"],
    ["Hair Highlighter", "Human Hair Highlighter"],
    ["Hair Volumizer", "Human Hair Volumizer"],
    ["Hairline Topper", "Human Hair Hairline Topper"],
    ["Human Hair Wigs", "Human Hair Wigs"],
  ])("%s → %s", (name, expected) => {
    expect(humanHairName(name)).toBe(expected);
  });

  it("descriptions say 100% human hair once, and promise no returns", () => {
    const text = categoryDescription("Hair Volumizer", null, free);
    expect(text).toContain("100% human hair volumizer");
    expect(text).not.toMatch(/hair hair|easy returns/i);
  });
});
