import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { setFetchForTests } from "@/lib/api/client";
import { relatedProducts } from "@/lib/product/related";
import { correctedResults } from "@/lib/search/corrected";

const json = (data: unknown, meta: unknown = null, status = 200) =>
  new Response(JSON.stringify({ success: status < 400, message: "OK", data, meta }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
const failed = () =>
  new Response(
    JSON.stringify({ success: false, message: "Not found", code: "NOT_FOUND", errors: [] }),
    { status: 404, headers: { "Content-Type": "application/json" } },
  );
const cards = (ids: string[]) => ids.map((id) => ({ id, name: id, slug: id }));
const pageMeta = (total: number) => ({
  page: 1,
  limit: 8,
  total,
  totalPages: total ? 1 : 0,
  hasNextPage: false,
  hasPreviousPage: false,
});

const product = {
  id: "me",
  slug: "square-topper",
  categories: [{ slug: "toppers" }],
} as Parameters<typeof relatedProducts>[0];

describe("You may also like: ranked by the API (plan 2026-12-16)", () => {
  afterEach(() => setFetchForTests(null));

  it("shows the API's order, at most 4, never the product itself", async () => {
    const asked: string[] = [];
    setFetchForTests(async (url) => {
      asked.push(String(url));
      return json(cards(["tagged", "me", "same-category", "mono", "newest"]));
    });
    expect((await relatedProducts(product)).map((p) => p.id)).toEqual([
      "tagged",
      "same-category",
      "mono",
      "newest",
    ]);
    expect(asked).toHaveLength(1);
    expect(asked[0]).toContain("/products/square-topper/related");
    expect(asked[0]).toContain("limit=4");
  });

  it("falls back to the category and the newest when the API can't rank", async () => {
    setFetchForTests(async (url) => {
      const address = String(url);
      if (address.includes("/related")) return failed();
      if (address.includes("category=toppers"))
        return json(cards(["me", "cat-1", "cat-2"]), pageMeta(3));
      return json(cards(["cat-1", "new-1", "new-2", "new-3"]), pageMeta(4));
    });
    expect((await relatedProducts(product)).map((p) => p.id)).toEqual([
      "cat-1",
      "cat-2",
      "new-1",
      "new-2",
    ]);
  });
});

describe("A search that finds nothing shows the corrected results (plan 2026-12-16)", () => {
  afterEach(() => setFetchForTests(null));

  it("searches the correction and returns its products", async () => {
    const asked: string[] = [];
    setFetchForTests(async (url) => {
      asked.push(String(url));
      if (String(url).includes("/suggest"))
        return json({ products: [], categories: [], didYouMean: "wig" });
      return json(cards(["wig-1", "wig-2"]), pageMeta(12));
    });
    expect(await correctedResults("wigz")).toEqual({
      q: "wig",
      products: cards(["wig-1", "wig-2"]),
      total: 12,
    });
    expect(asked[1]).toContain("search=wig");
    expect(asked[1]).toContain("limit=8");
  });

  it("is null without a correction, or when the API fails", async () => {
    setFetchForTests(async () => json({ products: [], categories: [], didYouMean: null }));
    expect(await correctedResults("zzzz")).toBeNull();
    setFetchForTests(async () => failed());
    expect(await correctedResults("wigz")).toBeNull();
  });
});

describe("Tags stay off the website (plan 2026-12-16)", () => {
  const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

  it("the storefront's product types have no tags", () => {
    const types = read("src/lib/api/types.ts");
    expect(types).not.toMatch(/\btags\??:/);
  });

  it("the product page and its structured data never mention tags or make keywords from them", () => {
    for (const file of [
      "src/app/(shop)/product/[slug]/page.tsx",
      "src/lib/product/structured-data.ts",
      "src/lib/seo/titles.ts",
      "src/lib/seo/product-seo.ts",
    ])
      expect(read(file)).not.toMatch(/\.tags\b/);
    for (const file of ["src/lib/product/structured-data.ts", "src/lib/seo/titles.ts"])
      expect(read(file)).not.toMatch(/keywords/i);
    // Meta keywords come only from the separate META keywords field set in the admin
    // (owner, 2026-12-24), never from the search tags.
    expect(read("src/lib/seo/product-seo.ts")).toMatch(/product\.metaKeywords/);
  });

  it("there are no tag pages", () => {
    expect(() => read("src/app/(shop)/tag/[slug]/page.tsx")).toThrow();
    expect(() => read("src/app/(shop)/tags/page.tsx")).toThrow();
  });
});
