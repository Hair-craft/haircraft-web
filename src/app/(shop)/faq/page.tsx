import { withSavedSeo } from "@/lib/api/seo";
import type { Metadata } from "next";
import { faqJsonLd } from "@/components/home/content";
import { FaqList } from "@/components/info/faq-list";
import { InfoPage } from "@/components/info/info-page";
import { RichText } from "@/components/info/rich-text";
import { SIZE_GUIDES_SECTION, SizeGuides } from "@/components/info/size-guides";
import { getFaqs } from "@/lib/api/faqs";

// The SEO Manager's text for this page wins (owner, 2026-12-28).
export function generateMetadata(): Promise<Metadata> {
  return withSavedSeo("page:faq", {
    title: "Frequently asked questions",
    description:
      "Answers about ordering, payment, delivery, returns and caring for human hair extensions.",
    alternates: { canonical: "/faq" },
  });
}

/**
 * `/faq`: every question, grouped, with search engines' FAQ data. The
 * questions are edited in the admin (owner, 2026-11-05); the shop's own are
 * shown when the API can't be reached.
 */
export default async function FaqPage() {
  const { groups } = await getFaqs();
  return (
    <InfoPage slug="faq" eyebrow="Help" title="Frequently asked questions">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqJsonLd(groups.flatMap((g) => g.faqs))).replace(/</g, "\\u003c"),
        }}
      />
      <p className="mt-6 text-lg leading-relaxed text-muted">
        <RichText text="Can't find your answer? Our [hair guides](/guides) go into more detail, or [contact us](/contact) and we'll help." />
      </p>
      {/* Size & fit first, above "Ordering and payment" (owner, 2026-12-29). */}
      <FaqList groups={groups} lead={SIZE_GUIDES_SECTION}>
        <SizeGuides />
      </FaqList>
    </InfoPage>
  );
}
