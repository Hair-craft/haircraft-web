"use client";

import Image from "next/image";
import { useState } from "react";
import { PhotoPlaceholder } from "./photo-placeholder";

/**
 * The photo an order line was bought with. Orders keep their own copy of the photo's
 * address; if that file is gone (a photo deleted before 2026-12-19, when deleting one
 * still removed files past orders used), the neutral placeholder shows instead of a
 * broken image (launch audit, 2026-12-19).
 */
export function OrderPhoto({
  src,
  sizes,
  className = "object-cover",
}: {
  src: string | null;
  sizes: string;
  className?: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || failed === src) return <PhotoPlaceholder size="small" />;
  return (
    <Image
      src={src}
      alt=""
      fill
      sizes={sizes}
      className={className}
      data-testid="order-photo"
      onError={() => setFailed(src)}
    />
  );
}
