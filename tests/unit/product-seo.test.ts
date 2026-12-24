import { describe, expect, it } from "vitest";
import { productSeo } from "@/lib/seo/product-seo";

const auto = { title: "Silk Topper — Human Hair", description: "The shop's own description." };

describe("product SEO fields from the admin (owner, 2026-12-24)", () => {
  it("uses the shop's own text when the fields are empty or missing", () => {
    for (const product of [{}, { metaTitle: null, metaDescription: "  ", metaKeywords: "" }])
      expect(productSeo(product, auto)).toEqual({
        title: "Silk Topper — Human Hair",
        socialTitle: "Silk Topper — Human Hair | Hair Craft",
        description: "The shop's own description.",
        keywords: undefined,
      });
  });

  it("uses a title that already ends in the brand as written, so the brand isn't added twice", () => {
    const seo = productSeo(
      { metaTitle: "11x13 Silk Base Hair Topper with Partition | Hair Craft" },
      auto,
    );
    expect(seo.title).toEqual({
      absolute: "11x13 Silk Base Hair Topper with Partition | Hair Craft",
    });
    expect(seo.socialTitle).toBe("11x13 Silk Base Hair Topper with Partition | Hair Craft");
    expect(productSeo({ metaTitle: "Silk Topper |  hair craft " }, auto).title).toEqual({
      absolute: "Silk Topper | hair craft",
    });
  });

  it("lets the layout add the brand to a title without it", () => {
    const seo = productSeo({ metaTitle: "Silk Base Hair Topper" }, auto);
    expect(seo.title).toBe("Silk Base Hair Topper");
    expect(seo.socialTitle).toBe("Silk Base Hair Topper | Hair Craft");
  });

  it("uses the description and splits the keywords", () => {
    const seo = productSeo(
      {
        metaDescription: "Shop Hair Craft's 11x13 cm silk base topper.",
        metaKeywords: "silk base hair topper,  100% human hair topper , ,crown coverage hair patch",
      },
      auto,
    );
    expect(seo.description).toBe("Shop Hair Craft's 11x13 cm silk base topper.");
    expect(seo.keywords).toEqual([
      "silk base hair topper",
      "100% human hair topper",
      "crown coverage hair patch",
    ]);
  });
});
