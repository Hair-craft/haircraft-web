import type { Metadata } from "next";
import type { PublicProduct } from "@/lib/api/types";

/** The brand the root layout's title template adds ("%s | Hair Craft"). */
const BRAND = "Hair Craft";
const ENDS_WITH_BRAND = /\|\s*hair\s*craft\s*$/i;

export interface ProductSeo {
  /** For `metadata.title`: an `absolute` title when it already names the brand. */
  title: Metadata["title"];
  /** The same title for Open Graph, always with the brand once. */
  socialTitle: string;
  description: string;
  /** For `<meta name="keywords">`; undefined: none. */
  keywords: string[] | undefined;
}

/**
 * The product page's search-engine text (owner, 2026-12-24): the META title,
 * description and keywords set in the admin, else the shop's own (`auto`,
 * from titles.ts). A title that already ends in "| Hair Craft" is used as
 * written, so the brand isn't added twice. The canonical address is not set
 * here: it is always the product page itself.
 */
export function productSeo(
  product: Pick<PublicProduct, "metaTitle" | "metaDescription" | "metaKeywords">,
  auto: { title: string; description: string },
): ProductSeo {
  const own = product.metaTitle?.replace(/\s+/g, " ").trim() || null;
  const title = own ?? auto.title;
  const branded = ENDS_WITH_BRAND.test(title);
  const keywords = (product.metaKeywords ?? "")
    .split(",")
    .map((word) => word.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  return {
    title: branded ? { absolute: title } : title,
    socialTitle: branded ? title : `${title} | ${BRAND}`,
    description: product.metaDescription?.replace(/\s+/g, " ").trim() || auto.description,
    keywords: keywords.length > 0 ? keywords : undefined,
  };
}
