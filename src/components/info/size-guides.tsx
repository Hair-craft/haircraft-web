import { SizeGuideFigure } from "@/components/product-page/size-guide-figure";
import { SIZE_GUIDES } from "@/lib/product/size-guide";

export const SIZE_GUIDES_SECTION = { id: "size-and-fit", heading: "Size & fit" };

/**
 * `/faq`'s size & fit guides: the topper coverage and wig measurement pictures, shown
 * in full one under the other, not opening and closing (owner, 2026-12-29). Each picture
 * carries its own title, so its heading is for screen readers only. Pictures, so not in
 * the FAQ data for search engines; their alt text carries what they say.
 */
export function SizeGuides() {
  const { id, heading } = SIZE_GUIDES_SECTION;
  return (
    <section aria-labelledby={id} className="mt-10">
      <h2 id={id} className="scroll-mt-28 font-display text-2xl md:text-3xl">
        {heading}
      </h2>
      <div className="mt-6 space-y-10">
        {SIZE_GUIDES.map((guide) => (
          <div key={guide.kind}>
            <h3 className="sr-only">{guide.question}</h3>
            <SizeGuideFigure guide={guide} sizes="(min-width: 768px) 48rem, 100vw" />
          </div>
        ))}
      </div>
    </section>
  );
}
