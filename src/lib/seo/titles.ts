import type { PublicProduct } from "@/lib/api/types";
import { descriptionText } from "@/lib/product/description";
import { formatPrice } from "@/lib/format";
import { lengthKeyCm, parseLengthKey } from "@/lib/product/length";
import { alwaysFree, type ShopPolicies } from "@/lib/info/policies";

/**
 * Keyword-led titles and descriptions for search results (S15b). Built from
 * the catalogue, so they stay true. Google shows about 60 characters of a
 * title and 155–160 of a description; "| Hair Craft" is added to titles by
 * the root layout's template.
 */
export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 160;
const BRAND_SUFFIX = " | Hair Craft".length;

/** The home page's title (used as-is, without the "| Hair Craft" suffix). */
export const HOME_TITLE = "Hair Craft — Human Hair Extensions, Toppers & Wigs in India";

export const HOME_DESCRIPTION =
  "Shop 100% human hair extensions in India: clip-ins, toppers for thinning hair, tape-ins, wigs and ponytails in every length and shade. Tracked delivery.";

/** Text cut at a word boundary, with an ellipsis, so it fits `max` characters. */
export function clip(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.5 ? cut.slice(0, space) : cut).replace(/[\s,.;:—-]+$/, "")}…`;
}

/**
 * "18 inch", "14–22 inch", "45–60 cm", "45 cm–1.2 m", or null without lengths.
 * Lengths are keys (`18`, `45~cm`, `1.2~m`; owner, 2026-11-21) or inches.
 */
export function lengthRange(lengths: (string | number)[]): string | null {
  const parsed = [...new Set(lengths.map(String))]
    .map((key) => parseLengthKey(key))
    .filter((l) => l !== null && l.value > 0)
    .sort((a, b) => lengthKeyCm(`${a!.value}~${a!.unit}`) - lengthKeyCm(`${b!.value}~${b!.unit}`));
  if (parsed.length === 0) return null;
  const first = parsed[0]!;
  const last = parsed[parsed.length - 1]!;
  if (first.value === last.value && first.unit === last.unit) return `${first.value} ${first.unit}`;
  return first.unit === last.unit
    ? `${first.value}–${last.value} ${first.unit}`
    : `${first.value} ${first.unit}–${last.value} ${last.unit}`;
}

const mentionsHumanHair = (name: string) => /human\s*hair/i.test(name);

/** Whether a page is about hair (the default) or an accessory such as a comb or wig cap (`hair-claim.ts`). */
export interface HairClaim {
  /** false: an accessory, never called human hair. */
  hair?: boolean;
}

/**
 * "Human Hair Wigs", "Human Hair Highlighter" (not "Human Hair Hair Highlighter"), or the
 * name itself when it already says human hair.
 */
export function humanHairName(name: string): string {
  if (mentionsHumanHair(name)) return name;
  return /^hair\b/i.test(name) ? `Human ${name}` : `Human Hair ${name}`;
}

/**
 * "Wrap-around Ponytail — Human Hair, 22 inch". Facts are dropped from
 * the end when the title (with "| Hair Craft") would be too long.
 */
export function productTitle(
  product: Pick<PublicProduct, "name" | "options">,
  { hair = true }: HairClaim = {},
): string {
  const facts = [
    // "100%" is in the description; the title keeps its few characters for the length.
    !hair || mentionsHumanHair(product.name) ? null : "Human Hair",
    lengthRange(product.options.lengths),
  ].filter((fact): fact is string => fact !== null);
  const room = TITLE_MAX - BRAND_SUFFIX;
  while (facts.length > 0) {
    const title = `${product.name} — ${facts.join(", ")}`;
    if (title.length <= room) return title;
    facts.pop();
  }
  return product.name;
}

/** "from ₹4,999" (or "₹4,999" when every option costs the same). */
export function priceFrom(product: Pick<PublicProduct, "priceRange">): string {
  const { min, max } = product.priceRange;
  return min === max ? formatPrice(min) : `from ${formatPrice(min)}`;
}

/**
 * A short delivery line for descriptions. No "easy returns": hair isn't taken back after
 * delivery (defective items are exchanged), so it isn't promised (2026-12-05).
 */
function servicePromise(policies: ShopPolicies | null): string {
  if (!policies) return "Tracked delivery across India.";
  if (alwaysFree(policies)) return "Free delivery across India.";
  // "₹599 and above": the order total qualifies at exactly ₹599 (management, 2026-12-28).
  return `Free delivery across India on ${formatPrice(policies.freeShippingThreshold)} and above.`;
}

/**
 * The product's own description (its first sentence), then its price and
 * the shop's promise, within 160 characters (the promise is dropped first).
 */
export function productDescription(
  product: Pick<PublicProduct, "name" | "description" | "priceRange">,
  policies: ShopPolicies | null,
  { hair = true }: HairClaim = {},
): string {
  const text = descriptionText(product.description);
  const own = (/^.*?[.!?](\s|$)/.exec(text)?.[0] ?? text).trim();
  const lead = own ? (/[.!?]$/.test(own) ? own : `${own}.`) : `${product.name}.`;
  const from = priceFrom(product);
  const price = hair ? `100% human hair, ${from}.` : `${from[0]!.toUpperCase()}${from.slice(1)}.`;
  const promise = servicePromise(policies);
  for (const text of [`${lead} ${price} ${promise}`, `${lead} ${price}`])
    if (text.length <= DESCRIPTION_MAX) return text;
  return clip(`${lead} ${price}`, DESCRIPTION_MAX);
}

/** A concern page's title: "Thinning Hair or a Wide Parting: Human Hair Solutions". */
export function concernTitle(title: string): string {
  const full = `${title}: Human Hair Solutions`;
  return full.length <= TITLE_MAX - BRAND_SUFFIX ? full : title;
}

/**
 * A concern page's description: its own line, what it offers, then the
 * shop's promise, within 160 characters.
 */
export function concernDescription(
  title: string,
  line: string | null,
  categories: string[],
  policies: ShopPolicies | null,
): string {
  const own = line?.trim() ? (/[.!?]$/.test(line.trim()) ? line.trim() : `${line.trim()}.`) : "";
  const lead = own ? `${title}? ${own}` : `${title}?`;
  const promise = servicePromise(policies);
  // Every category, else as many as fit followed by "and more" (2026-12-10: a concern with 7
  // categories had lost the whole sentence and was left with just its title).
  const offers = categories.map(
    (_, i) =>
      `Shop ${categories
        .slice(0, categories.length - i)
        .join(", ")
        .toLowerCase()}${i > 0 ? " and more" : ""} in 100% human hair.`,
  );
  const candidates = [
    ...offers.map((offer) => `${lead} ${offer} ${promise}`),
    ...offers.map((offer) => `${lead} ${offer}`),
    lead,
  ];
  for (const text of candidates) if (text.length <= DESCRIPTION_MAX) return text;
  return clip(lead, DESCRIPTION_MAX);
}

/** "Human Hair Clip-in Extensions in India" (no "Human Hair" twice); accessories: "Comb in India". */
export function categoryTitle(name: string, { hair = true }: HairClaim = {}): string {
  const base = hair ? humanHairName(name) : name;
  const title = `${base} in India`;
  return title.length <= TITLE_MAX - BRAND_SUFFIX ? title : base;
}

/** The category's own description, then the shop's promise, within 160 characters. */
export function categoryDescription(
  name: string,
  own: string | null,
  policies: ShopPolicies | null,
  { hair = true }: HairClaim = {},
): string {
  const lead = own?.trim()
    ? /[.!?]$/.test(own.trim())
      ? own.trim()
      : `${own.trim()}.`
    : hair
      ? `Shop ${name.toLowerCase()} in 100% human hair.`
      : `Shop ${name.toLowerCase()} for wearing and styling hair pieces.`;
  const shop = hair
    ? `Shop Hair Craft's 100% ${humanHairName(name).toLowerCase()} online.`
    : `Shop Hair Craft's ${name.toLowerCase()} online.`;
  // The delivery promise goes first if it doesn't fit, so the text ends on a whole sentence.
  for (const text of [`${lead} ${shop} ${servicePromise(policies)}`, `${lead} ${shop}`])
    if (text.length <= DESCRIPTION_MAX) return text;
  return clip(`${lead} ${shop}`, DESCRIPTION_MAX);
}
