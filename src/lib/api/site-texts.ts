import "server-only";
import { apiFetch } from "./client";
import { isApiError } from "./errors";

/**
 * The shop's words staff change in the admin's Site images (owner, 2026-12-08): the home
 * sections' words (`sections["hero-stylist"].badge`, …) and picture descriptions by slot
 * key. Refreshed at once when staff save (tag `home`).
 */
export interface SiteTexts {
  sections: Record<string, Record<string, string> | undefined>;
  descriptions: Record<string, string | undefined>;
}

const EMPTY: SiteTexts = { sections: {}, descriptions: {} };

/** Empty when the API is older or can't be reached: the shop then uses its own words. */
export async function getSiteTexts(): Promise<SiteTexts> {
  try {
    const data = await apiFetch<Partial<SiteTexts>>("/site-texts", {
      revalidate: 300,
      tags: ["home"],
    });
    return { sections: data?.sections ?? {}, descriptions: data?.descriptions ?? {} };
  } catch (error) {
    if (isApiError(error)) return EMPTY;
    throw error;
  }
}

/** A section's saved words for a field, else the shop's own. */
export function siteWords(
  texts: SiteTexts,
  section: string,
  field: string,
  builtIn: string,
): string {
  return texts.sections[section]?.[field]?.trim() || builtIn;
}

/** The first description staff wrote for any of these slots (one picture, several sizes), else the shop's own. */
export function siteAlt(
  texts: SiteTexts,
  keys: string | readonly string[],
  builtIn: string,
): string {
  for (const key of typeof keys === "string" ? [keys] : keys) {
    const text = texts.descriptions[key]?.trim();
    if (text) return text;
  }
  return builtIn;
}
