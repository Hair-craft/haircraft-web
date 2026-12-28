import type { Metadata } from "next";
import type { ImageUrls } from "@/lib/api/types";
import { openGraph } from "./open-graph";

/**
 * A page's SEO saved in the admin (owner, 2026-12-28): the SEO Manager for every
 * page, and the product editor for products (same fields). Null or missing: the
 * page's own text.
 */
export interface SavedSeo {
  metaTitle?: string | null;
  metaDescription?: string | null;
  metaKeywords?: string | null;
  ogTitle?: string | null;
  ogDescription?: string | null;
  ogImage?: { urls: ImageUrls; alt: string | null } | null;
}

/** The brand the root layout's title template adds ("%s | Hair Craft"). */
const BRAND = "Hair Craft";
const ENDS_WITH_BRAND = /\|\s*hair\s*craft\s*$/i;
const tidy = (text: string | null | undefined) => text?.replace(/\s+/g, " ").trim() || null;

/** "Silk Topper" → "Silk Topper | Hair Craft"; a title already ending in the brand is kept. */
export const withBrand = (title: string) =>
  ENDS_WITH_BRAND.test(title) ? title : `${title} | ${BRAND}`;

/** The words of a comma-separated keywords field, or undefined when there are none. */
export function keywordList(text: string | null | undefined): string[] | undefined {
  const words = (text ?? "")
    .split(",")
    .map((word) => word.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  return words.length > 0 ? words : undefined;
}

/** The title as the browser shows it (with the brand the layout adds). */
function shownTitle(title: Metadata["title"]): string | null {
  if (typeof title === "string") return withBrand(title);
  if (title && typeof title === "object" && "absolute" in title && title.absolute)
    return title.absolute;
  return null;
}

/**
 * A page's metadata with the SEO saved in the admin on top. Only what was saved
 * changes; everything else (canonical, robots, structured data, the page's own
 * share image when none was uploaded) is kept exactly as the page built it.
 * A META title that already ends in "| Hair Craft" is used as written, so the
 * brand is never shown twice. Robots is never touched: the site-wide noindex
 * stays until launch.
 */
export function applySeo(base: Metadata, saved: SavedSeo | null | undefined): Metadata {
  if (!saved) return base;
  const metaTitle = tidy(saved.metaTitle);
  const metaDescription = tidy(saved.metaDescription);
  const ogTitle = tidy(saved.ogTitle);
  const ogDescription = tidy(saved.ogDescription);
  const keywords = keywordList(saved.metaKeywords);
  const image = saved.ogImage ?? null;
  if (!metaTitle && !metaDescription && !ogTitle && !ogDescription && !keywords && !image)
    return base;

  const title: Metadata["title"] = metaTitle
    ? ENDS_WITH_BRAND.test(metaTitle)
      ? { absolute: metaTitle }
      : metaTitle
    : base.title;
  const description = metaDescription ?? base.description ?? undefined;

  const touchesSharing = Boolean(metaTitle || metaDescription || ogTitle || ogDescription || image);
  let sharing = base.openGraph;
  if (touchesSharing) {
    const canonical = base.alternates?.canonical;
    const page =
      base.openGraph ?? openGraph({ url: typeof canonical === "string" ? canonical : undefined });
    const pageTitle = (page as { title?: unknown }).title;
    sharing = {
      ...page,
      title:
        ogTitle ??
        (metaTitle
          ? withBrand(metaTitle)
          : typeof pageTitle === "string"
            ? pageTitle
            : (shownTitle(base.title) ?? undefined)),
      description:
        ogDescription ??
        metaDescription ??
        (page as { description?: string }).description ??
        base.description ??
        undefined,
      ...(image
        ? {
            images: [
              {
                url: image.urls.large,
                alt: image.alt ?? ogTitle ?? metaTitle ?? shownTitle(base.title) ?? BRAND,
              },
            ],
          }
        : {}),
    } as Metadata["openGraph"];
  }

  return {
    ...base,
    title,
    ...(description !== undefined ? { description } : {}),
    ...(keywords ? { keywords } : {}),
    ...(sharing ? { openGraph: sharing } : {}),
  };
}
