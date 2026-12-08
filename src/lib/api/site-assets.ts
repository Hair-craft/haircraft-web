import "server-only";
import { apiFetch } from "./client";
import { isApiError } from "./errors";

/** A picture or video staff replaced in the admin's Site images (owner, 2026-12-08). */
export interface SiteFile {
  kind: "image" | "video";
  url: string;
  posterUrl?: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
  durationSeconds?: number;
}

/** By slot key (`hero-stylist-desktop`, `story`, `logo`, …): the replaced file, or null. */
export type SiteAssets = Record<string, SiteFile | null | undefined>;

/**
 * The shop's replaced pictures and videos, refreshed at once when staff change one (tag
 * `home`). Empty when the API is older or can't be reached: every slot then uses the
 * shop's own file in `public/`, so the page never loses a picture.
 */
export async function getSiteAssets(): Promise<SiteAssets> {
  try {
    const data = await apiFetch<{ assets?: SiteAssets }>("/site-assets", {
      revalidate: 300,
      tags: ["home"],
    });
    return data?.assets ?? {};
  } catch (error) {
    if (isApiError(error)) return {};
    throw error;
  }
}

/** The replaced file's URL when it is the expected kind, else the built-in path. */
export function siteSrc(
  assets: SiteAssets,
  key: string,
  builtIn: string,
  kind: SiteFile["kind"] = "image",
): string {
  const file = assets[key];
  return file && file.kind === kind ? file.url : builtIn;
}

/**
 * A listing page's before / after photos (owner, 2026-12-08): those of its top-level
 * category (a sub-category uses its parent's). Null until both are uploaded.
 */
export function listingCompare(
  assets: SiteAssets,
  topCategoryId: string | undefined,
): { before: string; after: string } | null {
  if (!topCategoryId) return null;
  const before = assets[`listing-${topCategoryId}-before`];
  const after = assets[`listing-${topCategoryId}-after`];
  return before?.kind === "image" && after?.kind === "image"
    ? { before: before.url, after: after.url }
    : null;
}
