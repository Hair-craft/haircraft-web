import { withSavedSeo } from "@/lib/api/seo";
import type { Metadata } from "next";
import { isAccessoryCategory } from "@/lib/seo/hair-claim";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ApiUnavailable } from "@/components/api-unavailable";
import { routes } from "@/components/layout/nav";
import { ConsultBanner } from "@/components/layout/consult-banner";
import { ProductCard } from "@/components/product/product-card";
import { findCategory, getCategories, getFilterOptions, getProducts } from "@/lib/api/catalog";
import { isApiError } from "@/lib/api/errors";
import type { Category, PublicConcern } from "@/lib/api/types";
import { cx } from "@/lib/cx";
import { settings } from "@/lib/env";
import { EmptySearch, SearchForm, SearchHelp } from "@/components/search/search-parts";
import {
  addressOf,
  cleanSearch,
  DEFAULT_SORT,
  hasFilters,
  listingHref,
  parseListing,
  toApiQuery,
  type SearchParams,
} from "@/lib/listing/query";
import { MobileFilters, SortSelect } from "./listing-controls";
import { ActiveFilterChips, Breadcrumbs, NoResults, Pagination, type Crumb } from "./listing-parts";
import { FilterPanel } from "./filter-panel";
import { itemListJsonLd } from "@/lib/seo/item-list";
import { openGraph } from "@/lib/seo/open-graph";
import { isRefinedView, keepTracking, withoutTracking } from "@/lib/seo/params";
import {
  categoryDescription,
  categoryTitle,
  concernDescription,
  concernTitle,
} from "@/lib/seo/titles";
import { getShopPolicies } from "@/lib/api/shop";
import { jsonLdScript } from "@/lib/seo/json-ld";
import { ListingProvider, ListingResults } from "./listing-provider";
import { ComparePhotos } from "./compare-photos";
import { getSiteAssets, listingCompare } from "@/lib/api/site-assets";
import { getSiteTexts, siteAlt } from "@/lib/api/site-texts";

const SHOP_DESCRIPTION =
  "Clip-ins, hair toppers, tape-ins, wigs and ponytails in 100% human hair, in every length, colour and texture. Shop online with delivery across India.";

/** An API outage becomes `null` (the page shows a calm message instead of an error). */
async function load<T>(work: () => Promise<T>): Promise<T | null> {
  try {
    return await work();
  } catch (error) {
    if (isApiError(error)) return null;
    throw error;
  }
}

/**
 * The category for a slug, or 404 when there is none. With the API down the
 * category can't be checked, so `undefined` (the page shows the calm message).
 */
async function resolveCategory(slug: string | undefined) {
  if (slug === undefined) return { tree: await load(getCategories), found: null };
  const tree = await load(getCategories);
  if (tree === null) return { tree, found: undefined };
  const found = findCategory(tree, slug);
  if (!found) notFound();
  return { tree, found };
}

/** The search words in an address (`q`), tidied. */
const searchOf = (params: SearchParams) =>
  cleanSearch(Array.isArray(params.q) ? params.q[0] : params.q);

/** Search pages: never indexed (a shop's own search results aren't for search engines). */
export async function searchMetadata(searchParams: Promise<SearchParams>): Promise<Metadata> {
  const q = searchOf(await searchParams);
  return {
    title: q ? `Search results for “${q}”` : "Search",
    alternates: { canonical: routes.search },
    robots: { index: false, follow: true },
  };
}

/** A concern page's title, description and canonical address (the page itself 404s when hidden). */
export async function concernMetadata(
  concern: PublicConcern,
  searchParams: Promise<SearchParams>,
): Promise<Metadata> {
  const params = await searchParams;
  const base = routes.concern(concern.slug);
  const refined = isRefinedView(params);
  const page =
    typeof params.page === "string" && /^\d{1,4}$/.test(params.page) ? Number(params.page) : 1;
  const canonical = page > 1 ? `${base}?page=${page}` : base;
  const policies = await getShopPolicies();
  const title = `${concernTitle(concern.title)}${page > 1 ? ` — Page ${page}` : ""}`;
  const description = concernDescription(
    concern.title,
    concern.line,
    concern.categories.map((c) => c.name),
    policies,
  );
  const metadata: Metadata = {
    title,
    description,
    alternates: { canonical },
    openGraph: openGraph({ title: `${title} | Hair Craft`, description, url: canonical }),
    // Left out (not undefined) on plain views: an explicit undefined replaces the layout's
    // robots, which drops the site-wide noindex when ALLOW_INDEXING=false.
    ...(refined ? { robots: { index: false, follow: true } } : {}),
  };
  // The SEO Manager's text is for the first page (later pages keep "— Page N"; 2026-12-28).
  return page > 1 ? metadata : withSavedSeo(`concern:${concern.id}`, metadata);
}

export async function listingMetadata(
  categorySlug: string | undefined,
  searchParams: Promise<SearchParams>,
): Promise<Metadata> {
  const params = await searchParams;
  const { tree, found } = await resolveCategory(categorySlug);
  const base = categorySlug ? routes.category(categorySlug) : routes.shop;
  const name = found?.category.name;
  // Filtered or re-sorted views aren't indexed on their own; their canonical is the plain list (keeping the page).
  const refined = isRefinedView(params);
  const page =
    typeof params.page === "string" && /^\d{1,4}$/.test(params.page) ? Number(params.page) : 1;
  const canonical = page > 1 ? `${base}?page=${page}` : base;
  const policies = await getShopPolicies();
  // Later pages say which page they are, so search results never show two identical titles.
  const pageNote = page > 1 ? ` — Page ${page}` : "";
  // Accessories (combs, styling tools…) are never called human hair (2026-12-05).
  const hair = !(found && isAccessoryCategory(found.category, tree));
  const title = `${name ? categoryTitle(name, { hair }) : "Shop 100% Human Hair Extensions, Toppers & Wigs"}${pageNote}`;
  const description = name
    ? categoryDescription(name, found?.category.description ?? null, policies, { hair })
    : SHOP_DESCRIPTION;
  const metadata: Metadata = {
    title,
    description,
    alternates: { canonical },
    // A category has its own share image (its opengraph-image file).
    openGraph: openGraph({
      title: `${title} | Hair Craft`,
      description,
      url: canonical,
      ...(categorySlug ? { image: false as const } : {}),
    }),
    // Left out (not undefined) on plain views: an explicit undefined replaces the layout's
    // robots, which drops the site-wide noindex when ALLOW_INDEXING=false.
    ...(refined ? { robots: { index: false, follow: true } } : {}),
  };
  // The SEO Manager's text is for the first page (later pages keep "— Page N"; 2026-12-28).
  if (page > 1 || found === undefined) return metadata;
  return withSavedSeo(found ? `category:${found.category.id}` : "page:shop", metadata);
}

/**
 * `/shop` (all products), `/shop/<category>` and, with `search`, `/search?q=`:
 * heading, filters, sort, products and pages.
 */
export async function ListingPage({
  categorySlug,
  concern,
  searchParams,
  search = false,
}: {
  categorySlug?: string;
  /** A "Shop by concern" page: the products of all its categories (owner, 2026-11-03). */
  concern?: PublicConcern;
  searchParams: Promise<SearchParams>;
  /** The search results page: `q` is searched, sorted by relevance by default. */
  search?: boolean;
}) {
  // Ad and campaign tags (utm_*, gclid, fbclid…) don't change the view: they are left out
  // when the address is tidied, and kept on any redirect.
  const asked = await searchParams;
  const params = withoutTracking(asked);
  const { productsPerPage, siteUrl } = settings();
  const { tree, found } = await resolveCategory(categorySlug);
  const base = search
    ? routes.search
    : concern
      ? routes.concern(concern.slug)
      : categorySlug
        ? routes.category(categorySlug)
        : routes.shop;
  const q = search ? searchOf(params) : null;

  const trail: Crumb[] = search
    ? [
        { name: "Home", href: routes.home },
        { name: "Search", href: routes.search },
      ]
    : concern
      ? [
          { name: "Home", href: routes.home },
          { name: "Shop by concern", href: `${routes.home}#concerns` },
          { name: concern.title, href: base },
        ]
      : [
          { name: "Home", href: routes.home },
          { name: "Shop", href: routes.shop },
          ...(found
            ? [...found.ancestors, found.category].map((c) => ({
                name: c.name,
                href: routes.category(c.slug),
              }))
            : []),
        ];
  const title = search
    ? q
      ? `Results for “${q}”`
      : "Search"
    : concern
      ? concern.title
      : found
        ? found.category.name
        : "Shop all";
  const eyebrow = search
    ? "Search"
    : concern
      ? "Shop by concern"
      : found
        ? (found.ancestors.at(-1)?.name ?? "The collection")
        : "The collection";
  const description = search
    ? null
    : concern
      ? concern.line
      : found
        ? found.category.description
        : SHOP_DESCRIPTION;

  // The category's before / after photos (owner, 2026-12-08), on category pages only.
  const topCategory = found ? (found.ancestors[0] ?? found.category) : undefined;
  const compare =
    !search && !concern && topCategory
      ? listingCompare(await getSiteAssets(), topCategory.id)
      : null;
  // Staff's descriptions (Site images), kept after "Before:" / "After:" for screen readers.
  const texts = compare ? await getSiteTexts() : null;
  const photoAlt = (side: "before" | "after", word: string) =>
    `${word}: ${
      (texts && topCategory && siteAlt(texts, `listing-${topCategory.id}-${side}`, "")) ||
      topCategory?.name
    }`;

  const header = (
    <header>
      <Breadcrumbs trail={trail} siteUrl={siteUrl} />
      {/* A white card: badge, title, words, then the category pills (or the search box). */}
      <div className="relative mt-4 overflow-hidden rounded-2xl bg-white p-6 shadow-sm sm:p-8 md:p-12">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-16 size-80 rounded-full bg-mint opacity-70 blur-3xl"
        />
        <div
          className={cx(
            "relative",
            compare &&
              "md:grid md:grid-cols-[minmax(0,1fr)_15rem] md:items-center md:gap-10 lg:grid-cols-[minmax(0,1fr)_17rem]",
          )}
        >
          <div className="min-w-0">
            <div className="relative max-w-3xl">
              <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-sage px-3 py-1 text-[0.65rem] font-bold tracking-wider text-sage-ink uppercase shadow-sm">
                <span aria-hidden className="text-gold">
                  ✦
                </span>
                {eyebrow}
              </p>
              <h1 className="font-display text-3xl leading-tight font-semibold tracking-tight break-words sm:text-4xl">
                {title}
              </h1>
              {description ? (
                <p className="mt-4 leading-relaxed text-muted sm:text-lg">{description}</p>
              ) : null}
            </div>
            {search ? (
              <div className="relative mt-6">
                <SearchForm q={q} />
              </div>
            ) : concern ? (
              <ConcernCategoryLinks concern={concern} />
            ) : tree ? (
              <SubCategoryLinks tree={tree} found={found ?? null} />
            ) : null}
          </div>
          {compare && topCategory ? (
            <ComparePhotos
              className="mx-auto mt-6 max-w-[20rem] md:mt-0 md:max-w-none"
              before={{ src: compare.before, alt: photoAlt("before", "Before") }}
              after={{ src: compare.after, alt: photoAlt("after", "After") }}
            />
          ) : null}
        </div>
      </div>
    </header>
  );
  const shell = (body: React.ReactNode) => (
    <div className="mx-auto w-full max-w-7xl px-4 pt-6 pb-14 sm:px-6">
      {header}
      {body}
    </div>
  );

  if (search && q === null) {
    // `/search?q=` and the like: the empty search page, at its one address.
    if (Object.keys(params).length > 0) redirect(keepTracking(routes.search, asked));
    return shell(<EmptySearch tree={tree} />);
  }
  if (found === undefined) return shell(<ApiUnavailable retryHref={base} />);
  const options = await load(() => getFilterOptions(categorySlug, q ?? undefined, concern?.slug));
  if (!options) return shell(<ApiUnavailable retryHref={base} />);
  const parsed = parseListing(params, options);
  // Only the search page searches: a `q` on the shop's lists is dropped (and tidied away).
  const state = search
    ? parsed
    : { ...parsed, q: null, sort: parsed.sort === "relevance" ? DEFAULT_SORT : parsed.sort };
  const result = await load(() =>
    getProducts(toApiQuery(state, productsPerPage, categorySlug, concern?.slug)),
  );
  if (!result) return shell(<ApiUnavailable retryHref={base} />);

  const { total, totalPages } = result.meta;
  // A page past the end (e.g. after filters shrank the list) shows the last page instead.
  if (totalPages > 0 && state.page > totalPages)
    redirect(keepTracking(listingHref(base, { ...state, page: totalPages }), asked));
  // Any other spelling of this view (`?page=1`, the plain form's `length=18&length=20&min=`,
  // unknown values) is sent to its tidy address, so each view has exactly one.
  const tidy = listingHref(base, state);
  if (tidy !== addressOf(base, params)) redirect(keepTracking(tidy, asked));

  // A search that finds nothing on its own: just the help, full width (no empty filters or sort).
  if (state.q !== null && total === 0 && !hasFilters(state))
    return shell(
      <div className="mt-10">
        <SearchHelp q={state.q} tree={tree} />
      </div>,
    );

  return shell(
    <ListingProvider>
      {/* The toolbar: filter drop-downs (desktop) or the Filters button (phones), the count and sort. */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <aside aria-label="Filters" className="hidden lg:block">
            <FilterPanel base={base} state={state} options={options} mode="instant" layout="bar" />
          </aside>
          <div className="flex flex-1 flex-wrap items-center justify-between gap-3 lg:flex-none">
            <p id="results-count" role="status" className="text-sm text-muted">
              {total} {total === 1 ? "product" : "products"}
            </p>
            <div className="flex items-center gap-3">
              <MobileFilters base={base} state={state} options={options} />
              <SortSelect base={base} state={state} />
            </div>
          </div>
        </div>
        <ActiveFilterChips base={base} state={state} />
      </div>
      <div className="mt-8">
        <section aria-labelledby="results-count">
          {/* Product names are level-3 headings; this keeps the outline in order. */}
          <h2 className="sr-only">Products</h2>
          <ListingResults>
            {!search && result.items.length > 0 ? (
              <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                  __html: jsonLdScript(
                    itemListJsonLd(
                      title,
                      result.items,
                      siteUrl,
                      (state.page - 1) * productsPerPage + 1,
                    ),
                  ),
                }}
              />
            ) : null}
            {result.items.length === 0 ? (
              <NoResults base={base} state={state} />
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
                {result.items.map((product, i) => (
                  <li key={product.id}>
                    <ProductCard
                      product={product}
                      priority={i < 4}
                      sizes="(min-width: 1024px) 22vw, (min-width: 640px) 31vw, 46vw"
                    />
                  </li>
                ))}
              </ul>
            )}
            {totalPages > 1 ? (
              <div className="mt-10 flex flex-col items-center justify-between gap-4 sm:flex-row [&>nav]:mt-0">
                <p className="text-muted">
                  Showing{" "}
                  <span className="font-bold text-deep">
                    {(state.page - 1) * productsPerPage + 1}–
                    {Math.min(state.page * productsPerPage, total)}
                  </span>{" "}
                  of <span className="font-bold text-deep">{total}</span>
                </p>
                <Pagination base={base} state={state} totalPages={totalPages} />
              </div>
            ) : null}
          </ListingResults>
        </section>
        {result.items.length > 0 ? (
          <div className="mt-12">
            <ConsultBanner headingId="listing-consult-heading" />
          </div>
        ) : null}
      </div>
    </ListingProvider>,
  );
}

/** On a concern's page: its categories, each a link to that category alone. */
function ConcernCategoryLinks({ concern }: { concern: PublicConcern }) {
  return (
    <nav aria-label={`${concern.title}: categories`} className="relative mt-6">
      <ul className="flex flex-wrap gap-2">
        {concern.categories.map((category) => (
          <li key={category.slug}>
            <Link
              href={routes.category(category.slug)}
              className="inline-flex items-center rounded-full border border-line bg-white px-4 py-2 font-accent text-sm font-semibold transition-colors hover:border-deep hover:text-deep focus-visible:outline-2 focus-visible:outline-deep"
            >
              {category.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * Chips for moving around the category tree: on /shop the top-level
 * categories; on a category its sub-categories; on a sub-category its
 * siblings. Only categories with products are offered.
 */
function SubCategoryLinks({
  tree,
  found,
}: {
  tree: Category[];
  found: { category: Category; ancestors: Category[] } | null;
}) {
  const parent = found
    ? found.category.children.length > 0
      ? found.category
      : found.ancestors.at(-1)
    : null;
  const items = (parent ? parent.children : tree).filter((c) => c.productCount > 0);
  if (items.length === 0) return null;
  const all = parent
    ? {
        name: `All ${parent.name}`,
        href: routes.category(parent.slug),
        current: found?.category.slug === parent.slug,
        count: parent.productCount,
      }
    : { name: "All", href: routes.shop, current: true, count: null };
  const links = [
    all,
    ...items.map((c) => ({
      name: c.name,
      href: routes.category(c.slug),
      current: found?.category.slug === c.slug,
      count: c.productCount as number | null,
    })),
  ];
  return (
    <nav
      aria-label={parent ? `${parent.name} types` : "Shop by category"}
      className="relative mt-8 border-t border-line pt-6"
    >
      <ul className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {links.map((link) => (
          <li key={link.href} className="shrink-0">
            <Link
              href={link.href}
              aria-current={link.current ? "page" : undefined}
              className={cx(
                "inline-flex h-10 items-center rounded-full px-5 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep",
                link.current ? "bg-deep text-white shadow-sm" : "bg-sand hover:bg-sand-deep",
              )}
            >
              {link.name}
              {link.count !== null ? (
                <span className={link.current ? "ml-1 text-white/75" : "ml-1 text-muted"}>
                  ({link.count})
                </span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
