import type { Category } from "@/lib/api/types";

/**
 * Which products and categories are hair, so "100% human hair" / "Human Hair" is only
 * said where it's true (Phase 6 correction, 2026-12-05: combs, wig caps and the wig grip
 * band were described as human hair).
 *
 * Not hair: anything in the Hair Accessories branch of the category tree (today Comb and
 * Hair Styling Tools), or whose category name says it's a tool or accessory. Names, not
 * slugs, so a later slug change (`accessories-slug` → `hair-accessories`) changes nothing.
 */
const ACCESSORY_NAME = /accessor|\bcombs?\b|\bwig caps?\b|\bwig grips?\b|\bstyling tools?\b/i;

type Named = { name: string; slug: string };

/** The category and the ones above it (top level first), or null if it isn't in the tree. */
function pathTo(tree: Category[], slug: string): Category[] | null {
  for (const node of tree) {
    if (node.slug === slug) return [node];
    const below = pathTo(node.children, slug);
    if (below) return [node, ...below];
  }
  return null;
}

/** Is this category (or a category above it) an accessories/tools category? */
export function isAccessoryCategory(category: Named, tree: Category[] | null = null): boolean {
  const path = tree ? pathTo(tree, category.slug) : null;
  return (path ?? [category]).some((c) => ACCESSORY_NAME.test(c.name));
}

/**
 * Is the product an accessory (not hair)? Only when it has categories and every one of
 * them is an accessories category; anything also listed under a hair category stays hair.
 */
export function isAccessoryProduct(
  categories: readonly Named[],
  tree: Category[] | null = null,
): boolean {
  return categories.length > 0 && categories.every((c) => isAccessoryCategory(c, tree));
}
