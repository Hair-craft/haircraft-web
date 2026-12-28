import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { describe, expect, it } from "vitest";
import { applySeo, keywordList, withBrand } from "@/lib/seo/page-seo";
import { openGraph } from "@/lib/seo/open-graph";

const base: Metadata = {
  title: "Silk Topper — Human Hair",
  description: "The shop's own description.",
  alternates: { canonical: "/product/silk-topper" },
  openGraph: openGraph({
    title: "Silk Topper — Human Hair | Hair Craft",
    description: "The shop's own description.",
    url: "/product/silk-topper",
    images: [{ url: "https://cdn.example/photo.webp", alt: "Silk Topper" }],
  }),
};
const og = (m: Metadata) =>
  m.openGraph as {
    title?: string;
    description?: string;
    images?: { url: string; alt?: string }[];
    url?: string;
  };

describe("saved SEO on top of a page's own (owner, 2026-12-24 and 2026-12-28)", () => {
  it("leaves the page exactly as built when nothing is saved", () => {
    expect(applySeo(base, undefined)).toBe(base);
    expect(
      applySeo(base, { metaTitle: null, metaDescription: "  ", metaKeywords: "", ogImage: null }),
    ).toBe(base);
  });

  it("uses a title already ending in the brand as written, so the brand is never shown twice", () => {
    const seo = applySeo(base, {
      metaTitle: "11x13 Silk Base Hair Topper with Partition | Hair Craft",
    });
    expect(seo.title).toEqual({
      absolute: "11x13 Silk Base Hair Topper with Partition | Hair Craft",
    });
    expect(og(seo).title).toBe("11x13 Silk Base Hair Topper with Partition | Hair Craft");
    expect(applySeo(base, { metaTitle: "Silk Topper |  hair craft " }).title).toEqual({
      absolute: "Silk Topper | hair craft",
    });
  });

  it("lets the layout add the brand to a title without it", () => {
    const seo = applySeo(base, { metaTitle: "Silk Base Hair Topper" });
    expect(seo.title).toBe("Silk Base Hair Topper");
    expect(og(seo).title).toBe("Silk Base Hair Topper | Hair Craft");
    expect(withBrand("A | Hair Craft")).toBe("A | Hair Craft");
  });

  it("uses the description and keywords, and the shared-link text falls back to them", () => {
    const seo = applySeo(base, {
      metaDescription: "Shop Hair Craft's 11x13 cm silk base topper.",
      metaKeywords: "silk base hair topper,  100% human hair topper , ,crown coverage hair patch",
    });
    expect(seo.description).toBe("Shop Hair Craft's 11x13 cm silk base topper.");
    expect(og(seo).description).toBe("Shop Hair Craft's 11x13 cm silk base topper.");
    expect(og(seo).title).toBe("Silk Topper — Human Hair | Hair Craft");
    expect(seo.keywords).toEqual([
      "silk base hair topper",
      "100% human hair topper",
      "crown coverage hair patch",
    ]);
    expect(keywordList(" , ")).toBeUndefined();
  });

  it("uses the shared-link text and social image when saved, and keeps the canonical and the page's address", () => {
    const seo = applySeo(base, {
      metaTitle: "Silk Topper",
      ogTitle: "A topper that looks like your own hair",
      ogDescription: "Silk base, 100% human hair.",
      ogImage: {
        urls: {
          thumbnail: "t",
          medium: "m",
          large: "https://cdn.example/share.webp",
          original: "o",
        },
        alt: null,
      },
    });
    expect(og(seo)).toMatchObject({
      title: "A topper that looks like your own hair",
      description: "Silk base, 100% human hair.",
      url: "/product/silk-topper",
      images: [
        { url: "https://cdn.example/share.webp", alt: "A topper that looks like your own hair" },
      ],
    });
    expect(seo.alternates).toEqual({ canonical: "/product/silk-topper" });
    expect(seo.description).toBe("The shop's own description.");
  });

  it("keeps the page's own share image (e.g. a category's opengraph-image file) when none is uploaded", () => {
    const category: Metadata = {
      title: "Toppers in India",
      alternates: { canonical: "/shop/toppers" },
      openGraph: openGraph({
        title: "Toppers in India | Hair Craft",
        url: "/shop/toppers",
        image: false,
      }),
    };
    expect(og(applySeo(category, { metaTitle: "Hair Toppers" })).images).toBeUndefined();
  });

  it("gives a page without its own sharing details the saved text and its address", () => {
    const about: Metadata = {
      title: "About us",
      description: "About.",
      alternates: { canonical: "/about" },
    };
    const seo = applySeo(about, { metaDescription: "Who we are." });
    expect(og(seo)).toMatchObject({
      title: "About us | Hair Craft",
      description: "Who we are.",
      url: "/about",
    });
  });

  it("never touches robots, so the site-wide noindex stays until launch", () => {
    const refined: Metadata = { ...base, robots: { index: false, follow: true } };
    expect(applySeo(refined, { metaTitle: "X", metaDescription: "Y" }).robots).toEqual({
      index: false,
      follow: true,
    });
    expect("robots" in applySeo(base, { metaTitle: "X" })).toBe(false);
  });
});

describe("every public page reads its saved SEO (2026-12-28)", () => {
  const pages: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (name === "page.tsx") pages.push(path.replace(/\\/g, "/"));
    }
  };
  walk("src/app/(shop)");
  const isPublic = (path: string) =>
    !/\/(account|cart|checkout|sign-in|register|forgot-password|add-phone|wishlist|search|review)\b/.test(
      path,
    );

  it("has no public page with fixed metadata that would ignore the SEO Manager", () => {
    const fixed = pages.filter(
      (p) => isPublic(p) && /export const metadata\b/.test(readFileSync(p, "utf8")),
    );
    expect(fixed).toEqual([]);
  });

  it("connects each public page to its saved SEO", () => {
    const source = (p: string) => readFileSync(p, "utf8");
    const listing = readFileSync("src/components/listing/listing-page.tsx", "utf8");
    for (const p of pages.filter(isPublic)) {
      const text = source(p);
      const connected =
        /withSavedSeo\(/.test(text) ||
        /applySeo\(/.test(text) ||
        (/(listingMetadata|concernMetadata)\(/.test(text) && /withSavedSeo\(/.test(listing));
      expect(connected, p).toBe(true);
    }
  });
});
