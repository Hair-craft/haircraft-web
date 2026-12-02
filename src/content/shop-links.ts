/**
 * Where the guides and buying guides link to, in one place. The category
 * addresses follow the catalogue's category slugs: if a category is renamed
 * in the admin panel (its slug changes), change it here too.
 */
export const shopLinks = {
  shop: "/shop",
  // The live catalogue's slugs (SEO audit, 2026-12-02: the earlier clip-in-extensions,
  // seamless-clip-ins, toppers-on-head, lace-front-wigs and ponytails pages were 404s).
  clipIns: "/shop/hair-clip-ons",
  seamlessClipIns: "/shop/hair-clip-ons",
  toppers: "/shop/topper-slug",
  wigs: "/shop/wigs",
  /** No lace front category yet: the wigs. */
  laceFrontWigs: "/shop/wigs",
  /** The claw clip ponytails. */
  ponytails: "/shop/claw-clip",
  /** There's no tape-in category yet, so tape-ins are found by search. */
  tapeIns: "/search?q=tape-in",
  contact: "/contact",
  returns: "/returns",
  shipping: "/shipping",
  faq: "/faq",
  guides: "/guides",
  guide: (slug: string) => `/guides/${slug}`,
} as const;
