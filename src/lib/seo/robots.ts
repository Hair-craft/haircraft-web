import type { MetadataRoute } from "next";

/**
 * Pages search engines have no use for: personal pages, the checkout, sign-in,
 * the shop's own search results and the storefront's internal routes. They
 * are also marked "noindex" on the page itself.
 */
export const PRIVATE_PATHS = [
  "/account",
  "/checkout",
  "/cart",
  "/wishlist",
  "/sign-in",
  "/register",
  "/forgot-password",
  "/search",
  "/product/*/review",
  "/bff/",
];

/**
 * AI crawler policy (owner-approved, Phase 4, 2026-12-05). Tokens as each
 * operator documents them (OpenAI, Anthropic, Perplexity, Google, Apple,
 * Common Crawl, Bing), checked 2026-12-05.
 *
 * Named and welcome: search engines, AI search/answer crawlers and fetches a
 * person asks for, so the shop can be found and cited. Google-Extended is a
 * control token (Gemini use of content), not a crawler; allowing it keeps
 * Google's default. ChatGPT-User and Perplexity-User are user-requested
 * fetches whose operators say robots.txt may not apply; listed for clarity.
 *
 * A crawler that matches a named group ignores the `*` group entirely, so the
 * named group repeats the private paths.
 */
export const SEARCH_AND_ANSWER_BOTS = [
  "Googlebot",
  "bingbot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "PerplexityBot",
  "Perplexity-User",
  "Claude-SearchBot",
  "Claude-User",
  "Applebot",
  "Google-Extended",
];

/** Bulk collection for model training / open datasets: kept out of the whole site. */
export const RESTRICTED_BOTS = ["GPTBot", "ClaudeBot", "CCBot"];

/**
 * robots.txt: the live site (ALLOW_INDEXING=true) lets search engines and AI
 * search in, except the private paths, keeps the training crawlers above out,
 * and points everyone at the sitemap. Everywhere else (test servers, previews,
 * a laptop) nothing may be indexed.
 */
export function robotsFor(options: {
  siteUrl: string;
  allowIndexing: boolean;
}): MetadataRoute.Robots {
  if (!options.allowIndexing) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: [
      { userAgent: SEARCH_AND_ANSWER_BOTS, allow: "/", disallow: PRIVATE_PATHS },
      { userAgent: RESTRICTED_BOTS, disallow: "/" },
      { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
    ],
    sitemap: new URL("/sitemap.xml", options.siteUrl).toString(),
    host: options.siteUrl,
  };
}
