import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SIZE_GUIDES, TOPPER_GUIDE, WIG_GUIDE, sizeGuideFor } from "@/lib/product/size-guide";

// Size & fit guides (plan 2026-12-29-size-and-fit-guides.md).
const c = (name: string, slug = name.toLowerCase().replace(/\W+/g, "-")) => ({ name, slug });
const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("which product gets which guide", () => {
  it("every topper category gets the coverage guide, whatever its slug", () => {
    for (const name of [
      "Topper",
      "Butterfly Hair Topper",
      "Silk Base Hair Topper",
      "Hairline Topper",
      "Hair Toppers",
    ]) {
      expect(sizeGuideFor([c(name, "topper-slug")])).toBe(TOPPER_GUIDE);
    }
  });

  it("every wig category gets the measurement guide", () => {
    for (const name of ["Wigs", "Silk Base Wig", "Mono Wig"]) {
      expect(sizeGuideFor([c(name)])).toBe(WIG_GUIDE);
    }
  });

  it("accessories, clip-ons and styling get none", () => {
    for (const name of [
      "Wig Cap",
      "Wig Caps",
      "Wig Grip",
      "Comb",
      "Hair Accessories",
      "Clip Ons",
      "Hair Volumizer",
      "Scrunchies",
    ]) {
      expect(sizeGuideFor([c(name)])).toBeNull();
    }
    expect(sizeGuideFor([])).toBeNull();
  });

  it("a product in both a topper and a wig category gets the topper guide", () => {
    expect(sizeGuideFor([c("Wigs"), c("Hairline Topper")])).toBe(TOPPER_GUIDE);
  });

  it("an accessory also listed under wigs still gets the wig guide", () => {
    expect(sizeGuideFor([c("Wig Caps"), c("Wigs")])).toBe(WIG_GUIDE);
  });
});

describe("the pictures", () => {
  it("exist, are small WebP files and say in words what they show", () => {
    for (const guide of SIZE_GUIDES) {
      const file = join(process.cwd(), "public", guide.src);
      expect(existsSync(file)).toBe(true);
      expect(guide.src).toMatch(/\.webp$/);
      expect(statSync(file).size).toBeLessThan(250 * 1024);
      expect(guide.alt.length).toBeGreaterThan(150);
    }
    expect(TOPPER_GUIDE.alt).toMatch(/Minimal[^]*Parting[^]*Crown[^]*Wide/);
    expect(WIG_GUIDE.alt).toMatch(/Circumference[^]*Front to nape[^]*Petite[^]*Average[^]*Large/);
  });
});

describe("where they appear", () => {
  it("product page: a closed 'Size & fit' section above Description", () => {
    const view = read("src/components/product-page/product-view.tsx");
    const size = view.indexOf('title: "Size & fit"');
    expect(size).toBeGreaterThan(-1);
    expect(size).toBeLessThan(view.indexOf('title: "Description"'));
    expect(view.slice(size, size + 80)).toContain("closed: true");
    // The first section that isn't marked closed is the one that starts open.
    expect(view).toContain("open={i === opened}");
  });

  it("FAQ page: both guides first, above the questions, and first in the top row", () => {
    const page = read("src/app/(shop)/faq/page.tsx");
    expect(page).toContain("lead={SIZE_GUIDES_SECTION}");
    expect(page.indexOf("<SizeGuides />")).toBeGreaterThan(page.indexOf("<FaqList"));
    const list = read("src/components/info/faq-list.tsx");
    expect(list).toContain("[...(lead ? [lead] : []), ...groups]");
    // The lead section comes after the row of links and before the first group.
    expect(list.indexOf("{children}")).toBeGreaterThan(list.indexOf("</nav>"));
    expect(list.indexOf("{children}")).toBeLessThan(list.indexOf("{groups.map("));
  });

  it("FAQ page: the pictures are shown in full, not in opening and closing items", () => {
    const block = read("src/components/info/size-guides.tsx");
    expect(block).not.toMatch(/<details|<summary/);
    expect(block).toContain("SIZE_GUIDES.map");
  });

  it("not on the home page", () => {
    const home = read("src/app/(shop)/(home)/page.tsx");
    expect(home).not.toMatch(/SizeGuide/);
  });
});
