/**
 * The coming-soon gate: while the shop is closed (STORE_OPEN=false, the
 * production default until launch), every page shows the coming-soon page
 * at its own URL. With the shop open, HOME_COMING_SOON=true sends `/` to it
 * (owner, 2026-12-05): products, categories, bag and checkout still work.
 * That is a temporary redirect, not a rewrite: behind nginx the proxy sees
 * `localhost` while Next listens on 127.0.0.1, so a rewrite to an absolute URL
 * is treated as external and fails (500 on 2026-12-05). Redirects are fine.
 * Pure function, used by `proxy.ts` and unit tests.
 */

export const COMING_SOON_PATH = "/coming-soon";

/** Files every site needs, served the same whether the shop is open or not. */
const ALWAYS_SERVED = [
  // Lets monitoring check the storefront and API even before launch.
  /^\/bff\/health$/,
  // The API's cache refresh after admin changes (secret-protected).
  /^\/bff\/revalidate$/,
  /^\/robots\.txt$/,
  /^\/sitemap\.xml$/,
  /^\/(icon|apple-icon)(\.\w+)?$/,
  /^\/favicon\.ico$/,
  // Link previews (share images), so a shared link looks right even before launch.
  /(^|\/)(opengraph|twitter)-image(-[\w-]+)?$/,
];

export type GateDecision =
  | { action: "next" }
  | { action: "rewrite"; to: string }
  | { action: "redirect"; to: string; temporary?: true };

export function gateDecision(
  pathname: string,
  storeOpen: boolean,
  homeComingSoon = false,
): GateDecision {
  if (ALWAYS_SERVED.some((pattern) => pattern.test(pathname))) return { action: "next" };
  if (storeOpen) {
    if (homeComingSoon) {
      if (pathname === "/") return { action: "redirect", to: COMING_SOON_PATH, temporary: true };
      if (pathname === COMING_SOON_PATH) return { action: "next" };
    }
    // Old links to the coming-soon page go to the shop once it is open.
    return pathname === COMING_SOON_PATH ? { action: "redirect", to: "/" } : { action: "next" };
  }
  return pathname === COMING_SOON_PATH
    ? { action: "next" }
    : { action: "rewrite", to: COMING_SOON_PATH };
}
