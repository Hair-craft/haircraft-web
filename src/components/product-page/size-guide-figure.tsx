import Image from "next/image";
import type { SizeGuide } from "@/lib/product/size-guide";

/**
 * A size & fit picture (owner, 2026-12-29). It sits in a closed section, so the browser
 * only loads it when the section is opened (lazy). A tap opens it full size, so the small
 * text can be read on a phone.
 */
export function SizeGuideFigure({ guide, sizes }: { guide: SizeGuide; sizes: string }) {
  return (
    <figure>
      <a
        href={guide.src}
        target="_blank"
        rel="noopener"
        className="block overflow-hidden rounded-lg ring-1 ring-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep"
      >
        <Image
          src={guide.src}
          alt={guide.alt}
          width={guide.width}
          height={guide.height}
          sizes={sizes}
          // Small text in the picture: the sharper of the two allowed qualities.
          quality={80}
          loading="lazy"
          className="h-auto w-full"
        />
      </a>
      <figcaption className="mt-2 text-xs text-muted">
        Tap the picture to open it full size.
      </figcaption>
    </figure>
  );
}
