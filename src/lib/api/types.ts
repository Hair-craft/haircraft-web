/** The API's response envelope and the catalogue shapes the storefront uses. */

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface SuccessEnvelope<T> {
  success: true;
  message: string;
  data: T;
  meta: PaginationMeta | null;
}

export interface FieldError {
  field: string;
  messages: string[];
}

export interface ErrorEnvelope {
  success: false;
  code: string;
  message: string;
  errors: FieldError[];
  data: unknown;
}

export interface Paginated<T> {
  items: T[];
  meta: PaginationMeta;
}

/** Amounts are decimal strings in rupees, e.g. `"18397.00"`; never compute with them as floats. */
export type Money = string;

export interface ImageUrls {
  thumbnail: string;
  medium: string;
  large: string;
  original: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  productCount: number;
  children: Category[];
}

export interface ProductCard {
  id: string;
  name: string;
  slug: string;
  image: ImageUrls | null;
  imageAlt: string | null;
  /** The second photo, shown when the card is hovered (older API answers leave it out). */
  hoverImage?: ImageUrls | null;
  priceRange: { min: Money; max: Money };
  onSale: boolean;
  inStock: boolean;
  rating: number;
  reviewCount: number;
  /** Ticked "Best seller" in the admin (older API answers leave it out). */
  bestSeller?: boolean;
  /** Ticked "New arrival" in the admin (owner, 2026-11-24). */
  newArrival?: boolean;
  /**
   * The only variant on sale: nothing to choose, so the card adds it to the
   * bag (owner, 2026-11-13). Null with several (older API answers leave it out).
   */
  onlyVariantId?: string | null;
  /** A short line: the short description, else the headline (owner, 2026-11-24; older API answers leave it out). */
  summary?: string | null;
  /** The photo chosen for the home page's Best sellers (owner, 2026-11-24; older API answers leave it out). */
  homeImage?: ImageUrls | null;
  /** How the admin framed that photo (owner, 2026-11-24); null: centred. */
  homeFocus?: { x: number; y: number; zoom: number } | null;
  /** When the product or one of its options last changed (sitemap lastmod; older API answers leave it out). */
  updatedAt?: string;
}

/** A "Shop by concern" card (owner, 2026-11-03), managed in the admin. */
export interface PublicConcern {
  id: string;
  title: string;
  line: string | null;
  /** Its page in the shop: `/concern/<slug>`. */
  slug: string;
  /** Its own photo; null: show its first category's. */
  image: ImageUrls | null;
  imageAlt: string | null;
  /** Its live categories (at least one), in the shop's order. */
  categories: { name: string; slug: string }[];
}

/** The home page's "Shop by concern": heading, intro and the shown cards (at most 8). */
export interface ConcernSection {
  heading: string;
  intro: string;
  items: PublicConcern[];
}

/** An approved review, as the storefront may show it (first name and initial only). */
/** A customer's photo on a review. */
export interface ReviewPhoto {
  id: string;
  urls: ImageUrls;
  width: number;
  height: number;
}

export interface PublicReview {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  reviewerName: string;
  verifiedPurchase: boolean;
  photos: ReviewPhoto[];
  createdAt: string;
}

/** `GET /products/suggest`: what a search box suggests while the shopper types. */
export interface SearchSuggestions {
  /** Up to 5, most relevant first. */
  products: ProductCard[];
  /** Up to 3 categories whose names contain every word. */
  categories: { id: string; name: string; slug: string }[];
  /** When nothing matches: the search with misspelt words corrected, if that finds products. */
  didYouMean: string | null;
}

/** A product video (owner, 2026-11-06): an MP4 with its still frame; `variantId` set when it shows one option. */
export interface ProductVideo {
  id: string;
  url: string;
  poster: ImageUrls;
  durationSeconds: number;
  variantId: string | null;
  sortOrder: number;
}

/**
 * A product photo (`GET /products/:slug`). `variantIds`: the options it shows,
 * empty for the whole product (owner, 2026-11-20: one photo, several options);
 * an older API sends only `variantId`.
 */
export interface ProductImage {
  id: string;
  urls: ImageUrls;
  altText: string | null;
  variantIds?: string[];
  variantId: string | null;
  isPrimary: boolean;
  sortOrder: number;
}

/** One buyable option of a product: a length, colour and texture at a price. */
export interface PublicVariant {
  id: string;
  sku: string;
  /** null: no price yet, so it is not sold (`purchasable` false). */
  price: Money | null;
  salePrice: Money | null;
  /** The price paid: the sale price when on sale (null without a price). */
  effectivePrice: Money | null;
  onSale: boolean;
  /** The length, in `lengthUnit` (the name is historic). */
  lengthInches: number | null;
  /** inch, cm or m (owner, 2026-11-21); inch from an older API. */
  lengthUnit?: "inch" | "cm" | "m";
  color: string | null;
  texture: string | null;
  weightGrams: number | null;
  /** Size in cm (height × width), both or neither. */
  sizeHeightCm: number | null;
  sizeWidthCm: number | null;
  /** The size's unit as typed (null: cm). */
  sizeUnit?: string | null;
  /** The main variant this is a sub-variant of; null for a main variant. */
  parentVariantId: string | null;
  attributes: Record<string, string>;
  inStock: boolean;
  /** false for a main variant with sub-variants: one of those is bought instead. */
  purchasable: boolean;
}

/** `GET /products/:slug`: everything the product page needs. */
export interface PublicProduct {
  id: string;
  name: string;
  slug: string;
  /** One line shown in bold above the short description (optional). */
  description: string | null;
  attributes: Record<string, string>;
  /**
   * False: switched off in the admin, so the page has no Details tab (owner,
   * 2026-11-05). Missing (an older API) counts as shown.
   */
  showDetails?: boolean;
  /**
   * Search-engine text set in the admin (owner, 2026-12-24); null or missing
   * (an older API): the shop writes its own. See lib/seo/page-seo.ts.
   */
  metaTitle?: string | null;
  metaDescription?: string | null;
  /** Comma-separated. */
  metaKeywords?: string | null;
  /** Shared-link text and picture (SEO Manager, 2026-12-28); null: the META text, then the shop's own. */
  ogTitle?: string | null;
  ogDescription?: string | null;
  ogImage?: { urls: ImageUrls; alt: string | null } | null;
  /** Short videos, shown after the photos (owner, 2026-11-06); missing from an older API. */
  videos?: ProductVideo[];
  /** Swatch photos uploaded in the admin, by colour name (owner, 2026-11-06). */
  colorSwatches?: Record<string, string>;
  /** Colours whose round swatch is hidden in the admin: shown as text buttons (owner, 2026-11-10). */
  hiddenSwatchColors?: string[];
  categories: { id: string; name: string; slug: string }[];
  images: ProductImage[];
  variants: PublicVariant[];
  options: {
    /** Length keys: `18` (inches), `45~cm`, `1.2~m`; shortest first. */
    lengths: string[];
    colors: string[];
    textures: string[];
    weights: number[];
    /** Sizes as height x width in cm, e.g. `13x15`. */
    sizes: string[];
  };
  priceRange: { min: Money; max: Money };
  inStock: boolean;
  rating: number;
  reviewCount: number;
}

/** `GET /products/:slug/reviews/summary`. */
export interface ReviewSummary {
  average: number;
  count: number;
  breakdown: Record<"1" | "2" | "3" | "4" | "5", number>;
}
