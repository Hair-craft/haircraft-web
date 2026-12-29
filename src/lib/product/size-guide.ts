import { isAccessoryCategory } from "@/lib/seo/hair-claim";

/**
 * The size & fit pictures (owner, 2026-12-29): the topper coverage guide on every
 * topper page, the head-measurement guide on every wig page, and both on /faq.
 * The alt text spells out what each picture says, for screen readers and search engines.
 */
export type SizeGuide = {
  kind: "topper" | "wig";
  /** The FAQ page's question for it. */
  question: string;
  src: string;
  width: number;
  height: number;
  alt: string;
};

export const TOPPER_GUIDE: SizeGuide = {
  kind: "topper",
  question: "How do I choose the right topper coverage?",
  // v2 (owner, 2026-12-29): new design; a new name so browsers and the image cache fetch it fresh.
  src: "/images/guides/topper-coverage-guide-v2.webp",
  width: 1536,
  height: 1024,
  alt:
    "Size and fit: how to choose topper coverage. Minimal coverage: for mild thinning at the front. " +
    "Parting coverage: for a widening part or crown thinning. Crown coverage: for overall crown " +
    "thinning and added volume. Wide coverage: for advanced thinning or larger areas.",
};

export const WIG_GUIDE: SizeGuide = {
  kind: "wig",
  question: "How do I measure my head for a wig?",
  src: "/images/guides/wig-measurement-guide.webp",
  width: 1536,
  height: 1024,
  alt:
    "How to measure your head for a wig: 6 quick measurements. 1 Circumference: from your front " +
    "hairline, behind the ears, round the nape and back. 2 Front to nape: from the centre of your " +
    "front hairline, over the crown, to the nape. 3 Ear to ear, front: following your hairline across " +
    "the forehead. 4 Ear to ear, top: from the top of one ear, straight over the head, to the other. " +
    "5 Temple to temple: round the back of the head. 6 Nape of neck: straight across the hairline at " +
    "the back of your neck. Typical cap sizes in inches (around head, front to nape, ear to ear top): " +
    "Petite 20 to 21¼, 13¼, 13; Average 21¼ to 22½, 14¼, 13½; Large 22½ to 24, 15¼, 14. " +
    "Before you start: use a soft, flexible tape; flatten hair or wear a cap; keep the tape snug, " +
    "not tight; measure twice to be sure.",
};

export const SIZE_GUIDES = [TOPPER_GUIDE, WIG_GUIDE] as const;

const TOPPER = /\btoppers?\b/i;
const WIG = /\bwigs?\b/i;

type Named = { name: string; slug: string };

/**
 * The guide for a product, from its category names (the live topper category's slug is
 * `topper-slug`, so slugs aren't reliable). Accessories (wig caps, the wig grip band, combs)
 * get none. A product in both a topper and a wig category gets the topper guide.
 */
export function sizeGuideFor(categories: readonly Named[]): SizeGuide | null {
  const hair = categories.filter((c) => !isAccessoryCategory(c));
  if (hair.some((c) => TOPPER.test(c.name))) return TOPPER_GUIDE;
  if (hair.some((c) => WIG.test(c.name))) return WIG_GUIDE;
  return null;
}
