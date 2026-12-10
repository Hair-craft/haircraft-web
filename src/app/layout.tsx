import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { cookies, headers } from "next/headers";
import { PAGE_HEADER } from "@/lib/analytics/page-header";
import { isPrivatePage } from "@/lib/analytics/privacy";
import { ConsentBanner, type TrackerSnippet } from "@/components/analytics/consent-banner";
import { asConsent, CONSENT_COOKIE, TEST_COOKIE } from "@/lib/analytics/consent";
import { verifiedTestCode } from "@/lib/analytics/test-session";
import { allowedSnippets } from "@/lib/analytics/trackers";
import { Belgrano, Merriweather, Roboto_Slab } from "next/font/google";
import { settings } from "@/lib/env";
import { siteJsonLd } from "@/lib/seo/organization";
import { jsonLdScript } from "@/lib/seo/json-ld";
import { clarityScript } from "@/lib/analytics/clarity";
import { gtmHeadScript } from "@/lib/analytics/gtm";
import { metaPixelScript } from "@/lib/analytics/meta-pixel";
import { SNIPPET_IDS } from "@/lib/analytics/snippet-ids";
import { MetaPixelPageViews } from "@/components/analytics/meta-pixel-page-views";
import { PrivatePageWatch } from "@/components/analytics/private-page-watch";
import "./globals.css";

/** The owner's three fonts (2026-11-03): headlines, highlighters (labels, buttons, prices) and sub text. */
const display = Belgrano({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
});

const accent = Roboto_Slab({
  variable: "--font-accent",
  subsets: ["latin"],
});

const sans = Merriweather({
  variable: "--font-body",
  subsets: ["latin"],
});

/**
 * Merriweather italic on its own, not preloaded (phone speed, 2026-12-10): only pages that show
 * quotes or emphasis in written content download it (`.rich-text` in globals.css).
 */
const sansItalic = Merriweather({
  variable: "--font-body-italic",
  subsets: ["latin"],
  style: "italic",
  preload: false,
});

const description =
  "HairCraft (Hair Craft): premium hair extensions, wigs and ponytails, crafted for length, volume and confidence.";

/**
 * Defaults for every page; each page sets its own title and description. The
 * site address and indexing come from the settings, so a test or preview copy
 * is never indexed (ALLOW_INDEXING=true on the live site only).
 */
export function generateMetadata(): Metadata {
  const { siteUrl, allowIndexing, googleSiteVerification, bingSiteVerification } = settings();
  return {
    metadataBase: new URL(siteUrl),
    title: { default: "HairCraft — Premium Hair Extensions", template: "%s | HairCraft" },
    description,
    applicationName: "HairCraft",
    // Other sites (and Meta's Pixel, which reads the referrer) see only https://shop.haircraft.in,
    // never the page a visitor came from, e.g. a hair-concern page (owner, 2026-11-30).
    referrer: "strict-origin",
    robots: allowIndexing ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: { siteName: "HairCraft", locale: "en_IN", type: "website" },
    twitter: { card: "summary_large_image" },
    verification: {
      ...(googleSiteVerification ? { google: googleSiteVerification } : {}),
      ...(bingSiteVerification ? { other: { "msvalidate.01": bingSiteVerification } } : {}),
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Google Tag Manager on every page (owner, 2026-11-27), when GTM_ID is set (the live shop).
  // Microsoft Clarity too (owner, the same day), when CLARITY_ID is set; it starts after the page loads.
  // Meta Pixel too (owner, 2026-11-30), when META_PIXEL_ID is set; its library loads after the page.
  const { gtmId, clarityId, metaPixelId, metaTestPixelId } = settings();
  // Opt-in (owner, 2026-11-30): none of them runs until the visitor chooses (ConsentBanner):
  // Accept all, Analytics only (Tag Manager / GA4, Clarity) or Reject all (2026-12-01).
  const jar = await cookies();
  const stored = jar.get(CONSENT_COOKIE)?.value;
  const consent = asConsent(stored);
  // The consultant's review, round 4: trackers load only on approved (non-private) pages,
  // and in a controlled test session only the separate testing dataset's Meta Pixel (never
  // Tag Manager, GA4, Clarity or the live Pixel).
  const page = (await headers()).get(PAGE_HEADER) ?? "/";
  // Only a signed, unexpired session started with the owner's key (2026-12-02).
  const testSession = verifiedTestCode(jar.get(TEST_COOKIE)?.value) !== null;
  const tracking = !isPrivatePage(page);
  const snippets: TrackerSnippet[] = testSession
    ? metaTestPixelId
      ? [
          {
            id: SNIPPET_IDS.metaPixel,
            code: metaPixelScript(metaTestPixelId, "test"),
            purpose: "marketing" as const,
          },
        ]
      : []
    : [
        ...(gtmId
          ? [{ id: SNIPPET_IDS.gtm, code: gtmHeadScript(gtmId), purpose: "analytics" as const }]
          : []),
        ...(clarityId
          ? [
              {
                id: SNIPPET_IDS.clarity,
                code: clarityScript(clarityId),
                purpose: "analytics" as const,
              },
            ]
          : []),
        ...(metaPixelId
          ? [
              {
                id: SNIPPET_IDS.metaPixel,
                code: metaPixelScript(metaPixelId),
                purpose: "marketing" as const,
              },
            ]
          : []),
      ];
  const anyTracker = Boolean(gtmId || clarityId || metaPixelId);
  // Each tracker only with consent for its purpose (Consent Mode v2: Tag Manager sets
  // Google's consent defaults to denied, then this choice, before the container loads).
  const running = tracking ? allowedSnippets(snippets, consent) : [];
  return (
    <html
      lang="en-IN"
      className={`${display.variable} ${accent.variable} ${sans.variable} ${sansItalic.variable} h-full antialiased`}
    >
      {running.length > 0 ? (
        <head>
          {running.map((snippet) => (
            <script
              key={snippet.id}
              id={snippet.id}
              dangerouslySetInnerHTML={{ __html: snippet.code }}
            />
          ))}
        </head>
      ) : null}
      <body className="flex min-h-full flex-col">
        {/* No <noscript> fallbacks for Tag Manager or Meta (the consultant's review, round 4):
            they can't be filtered for private pages or test sessions. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLdScript(siteJsonLd(settings().siteUrl, description)),
          }}
        />
        {children}
        {metaPixelId ? (
          <Suspense fallback={null}>
            <MetaPixelPageViews />
          </Suspense>
        ) : null}
        {anyTracker ? (
          <>
            <ConsentBanner initial={consent} snippets={snippets} />
            <Suspense fallback={null}>
              <PrivatePageWatch snippets={snippets} />
            </Suspense>
          </>
        ) : null}
      </body>
    </html>
  );
}
