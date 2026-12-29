import { SizeGuideFigure } from "@/components/product-page/size-guide-figure";
import { SIZE_GUIDES } from "@/lib/product/size-guide";

export const SIZE_GUIDES_SECTION = { id: "size-and-fit", heading: "Size & fit" };

/**
 * `/faq`'s size & fit guides (owner, 2026-12-29): the topper coverage and wig measurement
 * pictures, each opening like the questions above. Pictures, so not in the FAQ data for
 * search engines; their alt text carries what they say.
 */
export function SizeGuides() {
  const { id, heading } = SIZE_GUIDES_SECTION;
  return (
    <section aria-labelledby={id} className="mt-10">
      <h2 id={id} className="scroll-mt-28 font-display text-2xl md:text-3xl">
        {heading}
      </h2>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {SIZE_GUIDES.map((guide) => (
          <li key={guide.kind}>
            <details name={id} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-4 text-left font-medium hover:text-deep-soft focus-visible:outline-2 focus-visible:outline-deep [&::-webkit-details-marker]:hidden">
                {guide.question}
                <span
                  aria-hidden
                  className="relative size-4 shrink-0 transition-transform duration-300 group-open:rotate-45"
                >
                  <span className="absolute top-1/2 left-0 h-px w-4 bg-current" />
                  <span className="absolute top-0 left-1/2 h-4 w-px bg-current" />
                </span>
              </summary>
              <div className="pb-5">
                <SizeGuideFigure guide={guide} sizes="(min-width: 768px) 48rem, 100vw" />
              </div>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
