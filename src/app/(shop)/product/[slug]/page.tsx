import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ApiUnavailable } from "@/components/api-unavailable";
import { routes } from "@/components/layout/nav";
import { Breadcrumbs } from "@/components/listing/listing-parts";
import { ProductCard } from "@/components/product/product-card";
import { ProductView } from "@/components/product-page/product-view";
import { descriptionHtml } from "@/lib/product/description-html";
import { Reviews } from "@/components/product-page/reviews";
import {
  getCategories,
  getNewArrivals,
  getProduct,
  getProducts,
  getReviewPage,
  getReviewSummary,
} from "@/lib/api/catalog";
import { isApiError } from "@/lib/api/errors";
import type { ProductCard as ProductCardData, PublicProduct } from "@/lib/api/types";
import { settings } from "@/lib/env";
import { galleryFor, variantFromSku } from "@/lib/product/variants";
import { productJsonLd } from "@/lib/product/structured-data";
import { getShopPolicies } from "@/lib/api/shop";
import { jsonLdScript } from "@/lib/seo/json-ld";
import { openGraph } from "@/lib/seo/open-graph";
import { isAccessoryProduct } from "@/lib/seo/hair-claim";
import { productDescription, productTitle } from "@/lib/seo/titles";
import { GuideCard } from "@/components/guides/guide-card";
import { categoryGuide } from "@/content/categories";
import { findGuide } from "@/content/guides";
import { myReview, reviewEligibility } from "@/lib/reviews/api";
import { getSession } from "@/lib/session/session";

/** The product, `null` when the API can't be reached, or the 404 page when there is no such product. */
async function loadProduct(slug: string): Promise<PublicProduct | null> {
  try {
    return await getProduct(slug);
  } catch (error) {
    if (isApiError(error)) {
      if (error.status === 404) notFound();
      return null;
    }
    throw error;
  }
}

/** Optional parts of the page: an API problem just leaves them out. */
async function quietly<T>(work: () => Promise<T>): Promise<T | null> {
  try {
    return await work();
  } catch (error) {
    if (isApiError(error)) return null;
    throw error;
  }
}

const productPath = (slug: string) => `/product/${encodeURIComponent(slug)}`;

export async function generateMetadata({
  params,
}: PageProps<"/product/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await loadProduct(slug);
  if (!product) return { title: "Product" };
  // Combs, wig caps and other accessories are never called human hair (2026-12-05).
  const tree = await getCategories().catch(() => null);
  const hair = !isAccessoryProduct(product.categories, tree);
  const title = productTitle(product, { hair });
  const description = productDescription(product, await getShopPolicies(), { hair });
  const photo = galleryFor(product.images, undefined)[0];
  return {
    title,
    description,
    // Every option (`?variant=`) shares the product's own address.
    alternates: { canonical: productPath(slug) },
    openGraph: openGraph({
      title: `${title} | HairCraft`,
      description,
      url: productPath(slug),
      images: photo ? [{ url: photo.urls.large, alt: photo.altText ?? product.name }] : undefined,
    }),
  };
}

/** Up to 4 other products from the product's category, topped up with the newest. */
async function relatedTo(product: PublicProduct): Promise<ProductCardData[]> {
  const category = product.categories[0]?.slug;
  const [sameCategory, newest] = await Promise.all([
    category
      ? quietly(async () => (await getProducts({ category, limit: 5 })).items)
      : Promise.resolve([]),
    quietly(() => getNewArrivals(8)),
  ]);
  const seen = new Set([product.id]);
  return [...(sameCategory ?? []), ...(newest ?? [])]
    .filter((p) => !seen.has(p.id) && seen.add(p.id))
    .slice(0, 4);
}

export default async function ProductPage({ params, searchParams }: PageProps<"/product/[slug]">) {
  const { slug } = await params;
  const query = await searchParams;
  const { siteUrl } = settings();
  const product = await loadProduct(slug);

  if (!product)
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
        <ApiUnavailable retryHref={productPath(slug)} />
      </div>
    );

  // One address per option: `?variant=<SKU>` exactly as the catalogue spells it, nothing else.
  const asked = typeof query.variant === "string" ? query.variant : undefined;
  const variant = variantFromSku(product.variants, asked);
  const askedVariant =
    asked === undefined
      ? undefined
      : product.variants.find((v) => v.sku.toLowerCase() === asked.trim().toLowerCase());
  // A main variant with sub-variants isn't sold itself: its address leads to one of them.
  const known =
    askedVariant !== undefined &&
    (askedVariant.id === variant?.id || variant?.parentVariantId === askedVariant.id);
  const tidy = known && variant ? `?variant=${variant.sku}` : "";
  const extra = Object.keys(query).some((key) => key !== "variant");
  if (extra || (asked !== undefined && `?variant=${asked}` !== tidy))
    redirect(`${productPath(slug)}${tidy ? `?variant=${encodeURIComponent(variant!.sku)}` : ""}`);

  const { accessToken } = await getSession();
  const [summary, firstReviews, related, mine, policies] = await Promise.all([
    quietly(() => getReviewSummary(slug)),
    quietly(() => getReviewPage(slug, "relevant", 1)),
    relatedTo(product),
    // Signed in: the shopper's own review, if any (to offer Edit and show its status).
    accessToken
      ? quietly(async () => {
          const { existingReviewId } = await reviewEligibility(accessToken, product.id);
          return existingReviewId ? await myReview(accessToken, existingReviewId) : null;
        })
      : null,
    getShopPolicies(),
  ]);

  const category = product.categories[0];
  // Guides for this kind of hair (its category's), or the general ones.
  const helpful = (
    categoryGuide(product.categories.map((c) => c.slug))?.guides ?? [
      "how-to-choose-hair-extensions",
      "how-to-care-for-human-hair-extensions",
    ]
  )
    .map(findGuide)
    .filter((guide) => guide !== null)
    .slice(0, 3);
  const trail = [
    { name: "Home", href: routes.home },
    { name: "Shop", href: routes.shop },
    ...(category ? [{ name: category.name, href: routes.category(category.slug) }] : []),
    { name: product.name, href: productPath(slug) },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            productJsonLd(product, siteUrl, { policies, reviews: firstReviews?.items ?? [] }),
          ),
        }}
      />
      {/* Not on phones (owner, 2026-11-03); search engines still read the trail. */}
      <div className="mb-6 hidden sm:block">
        <Breadcrumbs trail={trail} siteUrl={siteUrl} />
      </div>

      <ProductView
        product={product}
        initialSku={variant?.sku ?? ""}
        descriptionHtml={descriptionHtml(product.description)}
      />

      {summary && firstReviews ? (
        <div className="mt-10">
          <Reviews
            slug={slug}
            summary={summary}
            first={firstReviews.items}
            totalPages={firstReviews.meta.totalPages}
            mine={mine ? { status: mine.status } : null}
          />
        </div>
      ) : null}

      {helpful.length > 0 ? (
        <section aria-labelledby="guides-heading" className="mt-20">
          <h2 id="guides-heading" className="font-display text-3xl font-semibold sm:text-4xl">
            Helpful guides
          </h2>
          <ul className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {helpful.map((guide) => (
              <li key={guide.slug}>
                <GuideCard guide={guide} headingLevel={3} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {related.length > 0 ? (
        <section aria-labelledby="related-heading" className="mt-20">
          <h2 id="related-heading" className="font-display text-3xl font-semibold sm:text-4xl">
            You may also like
          </h2>
          <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
            {related.map((card) => (
              <li key={card.id}>
                <ProductCard product={card} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
