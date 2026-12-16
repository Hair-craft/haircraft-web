import "server-only";
import { getProducts, getSuggestions } from "@/lib/api/catalog";
import { isApiError } from "@/lib/api/errors";
import type { ProductCard } from "@/lib/api/types";

/** How many corrected results the "no results" page shows before linking to the rest. */
export const CORRECTED_RESULTS_SHOWN = 8;

export interface CorrectedResults {
  /** The search with misspelt words corrected, e.g. "wig" for "wigz". */
  q: string;
  products: ProductCard[];
  /** How many products the corrected search finds in all. */
  total: number;
}

/**
 * For a search that found nothing: the products the spelling correction
 * finds, shown straight away (plan 2026-12-16), or null when there is no
 * correction, it finds nothing, or the API can't be reached.
 */
export async function correctedResults(q: string): Promise<CorrectedResults | null> {
  try {
    const { didYouMean } = await getSuggestions(q);
    if (!didYouMean) return null;
    const found = await getProducts({ search: didYouMean, limit: CORRECTED_RESULTS_SHOWN });
    if (found.items.length === 0) return null;
    return { q: didYouMean, products: found.items, total: found.meta.total };
  } catch (error) {
    if (isApiError(error)) return null;
    throw error;
  }
}
