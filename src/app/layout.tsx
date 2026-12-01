import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { ConsentBanner, type TrackerSnippet } from "@/components/analytics/consent-banner";
import { CONSENT_COOKIE, type Consent } from "@/lib/analytics/consent";
import { Belgrano, Merriweather, Roboto_Slab } from "next/font/google";
import { settings } from "@/lib/env";
import { siteJsonLd } from "@/lib/seo/organization";
import { jsonLdScript } from "@/lib/seo/json-ld";
import { clarityScript } from "@/lib/analytics/clarity";
import { gtmHeadScript, gtmNoscriptSrc } from "@/lib/analytics/gtm";
import { metaPixelNoscriptSrc, metaPixelScript } from "@/lib/analytics/meta-pixel";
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
  style: ["normal", "italic"],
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
  const { gtmId, clarityId, metaPixelId } = settings();
  // Opt-in (owner, 2026-11-30): none of them runs until the visitor accepts (ConsentBanner).
  const stored = (await cookies()).get(CONSENT_COOKIE)?.value;
  const consent: Consent | null = stored === "granted" || stored === "denied" ? stored : null;
  const tracking = consent === "granted";
  const snippets: TrackerSnippet[] = [
    ...(gtmId ? [{ id: SNIPPET_IDS.gtm, code: gtmHeadScript(gtmId) }] : []),
    ...(clarityId ? [{ id: SNIPPET_IDS.clarity, code: clarityScript(clarityId) }] : []),
    ...(metaPixelId ? [{ id: SNIPPET_IDS.metaPixel, code: metaPixelScript(metaPixelId) }] : []),
  ];
  return (
    <html
      lang="en-IN"
      className={`${display.variable} ${accent.variable} ${sans.variable} h-full antialiased`}
    >
      {tracking && snippets.length > 0 ? (
        <head>
          {snippets.map((snippet) => (
            <script
              key={snippet.id}
              id={snippet.id}
              dangerouslySetInnerHTML={{ __html: snippet.code }}
            />
          ))}
        </head>
      ) : null}
      <body className="flex min-h-full flex-col">
        {tracking && gtmId ? (
          <noscript>
            <iframe
              src={gtmNoscriptSrc(gtmId)}
              height="0"
              width="0"
              title="Google Tag Manager"
              style={{ display: "none", visibility: "hidden" }}
            />
          </noscript>
        ) : null}
        {tracking && metaPixelId ? (
          <noscript>
            {/* eslint-disable-next-line @next/next/no-img-element -- Meta's 1×1 no-JavaScript counter */}
            <img
              src={metaPixelNoscriptSrc(metaPixelId)}
              height="1"
              width="1"
              alt=""
              style={{ display: "none" }}
            />
          </noscript>
        ) : null}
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
        {snippets.length > 0 ? (
          <>
            <ConsentBanner initial={consent} snippets={snippets} />
            <Suspense fallback={null}>
              <PrivatePageWatch />
            </Suspense>
          </>
        ) : null}
      </body>
    </html>
  );
}
