import type { Metadata } from "next";
import { openGraph } from "@/lib/seo/open-graph";
import { HOME_DESCRIPTION, HOME_TITLE } from "@/lib/seo/titles";
import { withSavedSeo } from "@/lib/api/seo";
import { Suspense } from "react";
import { Hero, HeroShutterPanel } from "@/components/home/hero";
import {
  BeforeAfterSection,
  BestSellersSection,
  ConcernSection,
  ConsultSection,
  MostLovedSection,
  PromiseStrip,
  FaqSection,
  SectionSkeleton,
  StorySection,
  TestimonialsSection,
} from "@/components/home/sections";

// The SEO Manager's text for the home page wins (owner, 2026-12-28).
export function generateMetadata(): Promise<Metadata> {
  return withSavedSeo("page:home", {
    title: { absolute: HOME_TITLE },
    description: HOME_DESCRIPTION,
    alternates: { canonical: "/" },
    openGraph: openGraph({
      title: HOME_TITLE,
      description: HOME_DESCRIPTION,
      url: "/",
    }),
  });
}

/**
 * The home page, after the owner's design (2026-10-31, updated 2026-11-03):
 * hero, shop by concern, best sellers, before and after (in place of the
 * categories, owner 2026-11-25), customer favourites, a
 * real review, WhatsApp advice, our story (photo left, words right), then the
 * FAQ (owner, 2026-11-05: "Why Hair Craft" removed). The hero renders first; each data
 * section streams in on its own, so a slow or failing section never holds
 * up (or blanks) the page.
 */
export default function HomePage() {
  return (
    <>
      <Hero />
      <HeroShutterPanel>
        <Suspense fallback={null}>
          <ConcernSection />
        </Suspense>
        {/* The shop's promise, running like the strip above the header (owner, 2026-11-23). */}
        <PromiseStrip />
        <Suspense fallback={null}>
          <BestSellersSection />
        </Suspense>
        {/* Before and after, in place of Shop by category (owner, 2026-11-25). */}
        <BeforeAfterSection />
        <Suspense fallback={<SectionSkeleton title="Customer favourites" />}>
          <MostLovedSection />
        </Suspense>
        <Suspense fallback={null}>
          <TestimonialsSection />
        </Suspense>
        <ConsultSection />
        <StorySection />
        <Suspense fallback={null}>
          <FaqSection />
        </Suspense>
      </HeroShutterPanel>
    </>
  );
}
