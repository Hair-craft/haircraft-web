import type { Faq } from "@/content/faq";
import { htmlText } from "@/lib/info/html-text";
import { plainText } from "@/lib/info/rich-text";

/**
 * Home page helpers that aren't catalogue data. The "Why Hair Craft" cards
 * were removed (owner, 2026-11-05). The FAQ is edited in the admin
 * (`src/lib/api/faqs.ts`), with the shop's own questions in
 * `src/content/faq.ts` as the fallback.
 */

export type { Faq } from "@/content/faq";

/** schema.org FAQPage for search engines (all answers, whatever is open on screen). */
export function faqJsonLd(items: Faq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      // Plain words: answers are HTML from getFaqs (older ones may still use marks).
      acceptedAnswer: {
        "@type": "Answer",
        text: /<[a-z][^>]*>/i.test(faq.answer) ? htmlText(faq.answer) : plainText(faq.answer),
      },
    })),
  };
}
