import { GUIDES } from "@/content/guides";
import { INFO_PAGES } from "@/content/pages";
import { getCategories } from "@/lib/api/catalog";
import { isApiError } from "@/lib/api/errors";
import type { Category } from "@/lib/api/types";
import { settings } from "@/lib/env";
import { llmsText } from "@/lib/seo/llms";
import { HOME_DESCRIPTION } from "@/lib/seo/titles";

// Read when the server runs (STORE_OPEN, ALLOW_INDEXING and the catalogue).
export const dynamic = "force-dynamic";

/** Every category with products, at any depth (as in the sitemap). */
function withProducts(categories: Category[]): Category[] {
  return categories.flatMap((c) => [
    ...(c.productCount > 0 ? [c] : []),
    ...withProducts(c.children),
  ]);
}

/** `/llms.txt`: the shop's map for AI assistants (only on the open, indexable live site). */
export async function GET() {
  const { siteUrl, storeOpen, allowIndexing } = settings();
  if (!storeOpen || !allowIndexing) return new Response("Not found", { status: 404 });
  let categories: Category[] = [];
  try {
    categories = withProducts(await getCategories());
  } catch (error) {
    // The API being down only leaves the categories out for a while.
    if (!isApiError(error)) throw error;
  }
  const body = llmsText({
    siteUrl,
    description: HOME_DESCRIPTION,
    categories,
    guides: GUIDES,
    infoPages: INFO_PAGES,
  });
  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
