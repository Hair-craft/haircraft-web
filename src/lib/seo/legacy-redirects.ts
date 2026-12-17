/**
 * Addresses people, payment gateways and Merchant Center often guess for the policy, contact and
 * sign-in pages, forwarded permanently (308) to the real page (plan
 * dev/plan/2026-12-16-policy-and-login-redirects.md). Loaded by next.config.ts, so no `@/` imports.
 * Query strings are kept: /login?next=/cart → /sign-in?next=/cart.
 */
const FORWARDS: Record<string, readonly string[]> = {
  "/privacy": ["/privacy-policy", "/privacy-notice"],
  "/shipping": ["/shipping-policy", "/delivery", "/delivery-policy", "/shipping-and-delivery"],
  "/returns": [
    "/refund-policy",
    "/refunds",
    "/return-policy",
    "/returns-policy",
    "/exchange-policy",
    "/cancellation-policy",
    "/returns-and-refunds",
  ],
  "/terms": ["/terms-and-conditions", "/terms-of-service", "/terms-of-use", "/tos"],
  "/sign-in": ["/login", "/signin", "/log-in"],
  "/register": ["/signup", "/sign-up"],
  "/contact": ["/contact-us"],
  "/about": ["/about-us"],
  // My reviews was removed (owner, 2026-12-17); reviews are written and edited from each order.
  "/account/orders": ["/account/reviews"],
};

export const legacyRedirects = Object.entries(FORWARDS).flatMap(([destination, sources]) =>
  sources.map((source) => ({ source, destination, permanent: true as const })),
);
