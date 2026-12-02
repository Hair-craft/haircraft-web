import type { MetadataRoute } from "next";
import { routes } from "@/components/layout/nav";
import { GUIDES } from "@/content/guides";
import { INFO_PAGES, LAST_UPDATED } from "@/content/pages";
import { getCategories, getConcerns, getProducts } from "@/lib/api/catalog";
import { isApiError } from "@/lib/api/errors";
import type { Category, ProductCard } from "@/lib/api/types";
import { settings } from "@/lib/env";

// Built per request: it depends on STORE_OPEN, which is read when the server runs, not at build.
export const dynamic = "force-dynamic";

/** Every category with products, at any depth. */
function withProducts(categories: Category[]): Category[] {
  return categories.flatMap((c) => [
    ...(c.productCount > 0 ? [c] : []),
    ...withProducts(c.children),
  ]);
}

/** A valid date, or undefined (an older API sends no `updatedAt`). */
function dateOf(value: string | undefined): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** The latest of some dates (undefined when there are none). */
function latest(dates: (Date | undefined)[]): Date | undefined {
  const times = dates.filter((d): d is Date => d !== undefined).map((d) => d.getTime());
  return times.length > 0 ? new Date(Math.max(...times)) : undefined;
}

/**
 * The home page always; the shop, its categories and products only while the shop is
 * open (while closed they show Coming soon, which search engines shouldn't
 * index under those addresses).
 *
 * `lastmod` (SEO audit, 2026-12-02) is only given when it is known to be true: a product's
 * last change (its own or an option's: price, stock status, photos), the shop list's
 * newest product change, the info pages' and guides' review dates. Categories and concern
 * pages have none (their lists change with their products).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { storeOpen, siteUrl } = settings();
  const url = (path: string) => new URL(path, siteUrl).toString();
  const entries: MetadataRoute.Sitemap = [
    { url: url("/"), lastModified: new Date(), changeFrequency: "weekly", priority: 1 },
  ];
  if (!storeOpen) return entries;

  const shop: MetadataRoute.Sitemap[number] = {
    url: url(routes.shop),
    changeFrequency: "daily",
    priority: 0.9,
  };
  entries.push(shop);
  for (const page of INFO_PAGES)
    entries.push({
      url: url(page.href),
      lastModified: new Date(`${LAST_UPDATED[page.slug]}T00:00:00Z`),
      changeFrequency: "monthly",
      priority: 0.4,
    });
  const guideDates = GUIDES.map((guide) => new Date(`${guide.updated}T00:00:00Z`));
  entries.push({
    url: url("/guides"),
    lastModified: latest(guideDates),
    changeFrequency: "weekly",
    priority: 0.6,
  });
  GUIDES.forEach((guide, i) =>
    entries.push({
      url: url(`/guides/${guide.slug}`),
      lastModified: guideDates[i],
      changeFrequency: "monthly",
      priority: 0.6,
    }),
  );
  try {
    for (const category of withProducts(await getCategories()))
      entries.push({
        url: url(routes.category(category.slug)),
        changeFrequency: "daily",
        priority: 0.8,
      });
    // The shown "Shop by concern" pages.
    for (const concern of (await getConcerns()).items)
      entries.push({
        url: url(routes.concern(concern.slug)),
        changeFrequency: "weekly",
        priority: 0.7,
      });
    // Every active product, 100 at a time (at most 50 pages: 5,000 products).
    const products: ProductCard[] = [];
    for (let page = 1; page <= 50; page++) {
      const { items, meta } = await getProducts({ page, limit: 100 });
      products.push(...items);
      if (!meta.hasNextPage) break;
    }
    for (const product of products) {
      const lastModified = dateOf(product.updatedAt);
      entries.push({
        url: url(`/product/${encodeURIComponent(product.slug)}`),
        ...(lastModified ? { lastModified } : {}),
        changeFrequency: "weekly",
        priority: 0.7,
        // The product's main photo, for image search.
        ...(product.image ? { images: [product.image.large] } : {}),
      });
    }
    const newest = latest(products.map((p) => dateOf(p.updatedAt)));
    if (newest) shop.lastModified = newest;
  } catch (error) {
    // The API being down only shortens the sitemap for a while.
    if (!isApiError(error)) throw error;
  }
  return entries;
}
