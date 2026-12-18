import type { PublicProduct, PublicReview, PublicVariant } from "@/lib/api/types";
import { sizeText } from "./size";
import { descriptionText } from "./description";
import { galleryFor } from "./variants";
import type { ShopPolicies } from "@/lib/info/policies";
import { returnPolicy, shippingDetails } from "@/lib/seo/commerce";

/** Reviews shown to search engines with a product (Google uses a few). */
export const MAX_JSON_LD_REVIEWS = 5;

/** Photos given per option (Google uses the first; a few help image search). */
const MAX_VARIANT_IMAGES = 3;

type Sellable = PublicVariant & { effectivePrice: string };

/** "18 in" / "45 cm" / "1.2 m"; null without a length. */
function lengthText(variant: PublicVariant): string | null {
  if (variant.lengthInches === null) return null;
  const unit = variant.lengthUnit === "cm" ? "cm" : variant.lengthUnit === "m" ? "m" : "in";
  return `${variant.lengthInches} ${unit}`;
}

/**
 * The option's size as the shop's catalogue feed writes it: its length and its
 * height × width, e.g. "16 in" or "13 × 15 cm" (null without either).
 */
function sizeOf(variant: PublicVariant): string | null {
  return [lengthText(variant), sizeText(variant)].filter(Boolean).join(", ") || null;
}

/** "18 in, Natural Black, Straight, 100 g" for an option. */
function optionName(variant: PublicVariant): string {
  return [
    lengthText(variant),
    variant.color,
    variant.texture,
    sizeText(variant),
    variant.weightGrams === null ? null : `${variant.weightGrams} g`,
  ]
    .filter(Boolean)
    .join(", ");
}

/**
 * schema.org properties for what the option is. Texture goes in `pattern`, as in the
 * catalogue feed (Meta and Google read the same values from both).
 */
function attributesOf(variant: PublicVariant) {
  const size = sizeOf(variant);
  return {
    ...(variant.color ? { color: variant.color } : {}),
    ...(size ? { size } : {}),
    ...(variant.texture ? { pattern: variant.texture } : {}),
    ...(variant.weightGrams !== null
      ? {
          weight: {
            "@type": "QuantitativeValue",
            value: variant.weightGrams,
            unitCode: "GRM",
          },
        }
      : {}),
  };
}

/** The schema.org properties Google reads in `variesBy` that differ between the options. */
function variesBy(variants: PublicVariant[]): string[] {
  const differs = (value: (v: PublicVariant) => string | null) =>
    new Set(variants.map((v) => value(v) ?? "")).size > 1;
  return [
    ...(differs((v) => v.color) ? ["https://schema.org/color"] : []),
    ...(differs(sizeOf) ? ["https://schema.org/size"] : []),
    ...(differs((v) => v.texture) ? ["https://schema.org/pattern"] : []),
  ];
}

/**
 * schema.org for search engines and AI shopping answers (SEO audit, 2026-12-02: Product
 * and ProductGroup, as Google describes product variants):
 *
 * - one option customers can buy: a `Product` with one `Offer`
 * - several: a `ProductGroup` (`productGroupID` = the product's id, as in the catalogue
 *   feed's `item_group_id` and the Pixel's product_group) with `variesBy` and one
 *   `Product` per option in `hasVariant`: its SKU, colour, size, texture (`pattern`),
 *   weight, its own photos, its own address (`?variant=SKU`, which opens that option) and
 *   its `Offer` (price, stock, delivery details and the returns policy when the shop's
 *   rules are known)
 * - the rating and up to 5 approved reviews, only when the product has reviews (search
 *   engines reject a rating of 0 from 0 reviews)
 *
 * Everything comes from what the page shows; a product without photos gives no `image`
 * (an empty list fails validation; the photos should be added in the admin).
 */
export function productJsonLd(
  product: PublicProduct,
  siteUrl: string,
  extra: { policies?: ShopPolicies | null; reviews?: PublicReview[] } = {},
) {
  const url = new URL(`/product/${encodeURIComponent(product.slug)}`, siteUrl).toString();
  // Only what can be bought (not a main variant that has sub-variants).
  const variants = product.variants.filter(
    (v): v is Sellable => v.purchasable !== false && v.effectivePrice !== null,
  );
  const policies = extra.policies ?? null;
  const reviews =
    product.reviewCount > 0 ? (extra.reviews ?? []).slice(0, MAX_JSON_LD_REVIEWS) : [];
  const images = product.images.map((image) => image.urls.large);

  const offerFor = (variant: Sellable) => ({
    "@type": "Offer",
    sku: variant.sku,
    price: variant.effectivePrice,
    priceCurrency: "INR",
    availability: variant.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    itemCondition: "https://schema.org/NewCondition",
    url: `${url}?variant=${encodeURIComponent(variant.sku)}`,
    ...(policies
      ? {
          shippingDetails: shippingDetails(policies, variant.effectivePrice),
          hasMerchantReturnPolicy: returnPolicy(siteUrl),
        }
      : {}),
  });

  const common = {
    "@context": "https://schema.org",
    name: product.name,
    description: descriptionText(product.description) || undefined,
    ...(images.length > 0 ? { image: images } : {}),
    url,
    brand: { "@type": "Brand", name: "Hair Craft" },
    category: product.categories[0]?.name,
    ...(product.reviewCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.rating,
            reviewCount: product.reviewCount,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    ...(reviews.length > 0
      ? {
          review: reviews.map((review) => ({
            "@type": "Review",
            reviewRating: {
              "@type": "Rating",
              ratingValue: review.rating,
              bestRating: 5,
              worstRating: 1,
            },
            author: { "@type": "Person", name: review.reviewerName },
            datePublished: review.createdAt.slice(0, 10),
            ...(review.title ? { name: review.title } : {}),
            ...(review.body ? { reviewBody: review.body } : {}),
          })),
        }
      : {}),
  };

  if (variants.length <= 1) {
    const only = variants[0];
    return {
      ...common,
      "@type": "Product" as const,
      ...(only ? { sku: only.sku, ...attributesOf(only), offers: offerFor(only) } : {}),
    };
  }

  return {
    ...common,
    "@type": "ProductGroup" as const,
    productGroupID: product.id,
    variesBy: variesBy(variants),
    hasVariant: variants.map((variant) => {
      const own = galleryFor(product.images, variant.id, variant.parentVariantId)
        .slice(0, MAX_VARIANT_IMAGES)
        .map((image) => image.urls.large);
      const option = optionName(variant);
      return {
        "@type": "Product",
        sku: variant.sku,
        name: option ? `${product.name} (${option})` : product.name,
        url: `${url}?variant=${encodeURIComponent(variant.sku)}`,
        ...(own.length > 0 ? { image: own } : {}),
        ...attributesOf(variant),
        offers: offerFor(variant),
      };
    }),
  };
}
