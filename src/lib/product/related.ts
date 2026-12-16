import "server-only";
import { getNewArrivals, getProducts, getRelatedProducts } from "@/lib/api/catalog";
import { isApiError } from "@/lib/api/errors";
import type { ProductCard, PublicProduct } from "@/lib/api/types";

/** How many products "You may also like" shows. */
export const RELATED_SHOWN = 4;

/** Optional parts of a page: an API problem just leaves them out. */
async function quietly<T>(work: () => Promise<T>): Promise<T | null> {
  try {
    return await work();
  } catch (error) {
    if (isApiError(error)) return null;
    throw error;
  }
}

/**
 * "You may also like": up to 4 products as the API ranks them (shared tags,
 * categories and attributes, then the newest; plan 2026-12-16). If that
 * fails (e.g. an older API), 4 other products from the product's first
 * category, topped up with the newest, as before.
 */
export async function relatedProducts(
  product: Pick<PublicProduct, "id" | "slug" | "categories">,
): Promise<ProductCard[]> {
  const ranked = await quietly(() => getRelatedProducts(product.slug, RELATED_SHOWN));
  if (ranked) return ranked.filter((p) => p.id !== product.id).slice(0, RELATED_SHOWN);
  const category = product.categories[0]?.slug;
  const [sameCategory, newest] = await Promise.all([
    category
      ? quietly(async () => (await getProducts({ category, limit: RELATED_SHOWN + 1 })).items)
      : Promise.resolve([]),
    quietly(() => getNewArrivals(8)),
  ]);
  const seen = new Set([product.id]);
  return [...(sameCategory ?? []), ...(newest ?? [])]
    .filter((p) => !seen.has(p.id) && seen.add(p.id))
    .slice(0, RELATED_SHOWN);
}
