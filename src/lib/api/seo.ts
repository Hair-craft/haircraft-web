import "server-only";
import { applySeo, type SavedSeo } from "@/lib/seo/page-seo";
import type { Metadata } from "next";
import { apiFetch } from "./client";
import { isApiError } from "./errors";

/**
 * Every page's SEO saved in the admin's SEO Manager (owner, 2026-12-28), by key
 * (`page:home`, `guide:<slug>`, `category:<id>`, `concern:<id>`), refreshed at once
 * when it changes there (tag `seo`). Empty when the API can't be reached: the pages
 * then use their own text, as before.
 */
export async function getSavedSeo(): Promise<Record<string, SavedSeo>> {
  try {
    const data = await apiFetch<{ pages: Record<string, SavedSeo> }>("/seo/pages", {
      revalidate: 300,
      tags: ["seo"],
    });
    return data.pages ?? {};
  } catch (error) {
    if (isApiError(error)) return {};
    throw error;
  }
}

/** A page's metadata with its saved SEO on top (see `applySeo`). */
export async function withSavedSeo(key: string, base: Metadata): Promise<Metadata> {
  return applySeo(base, (await getSavedSeo())[key]);
}
