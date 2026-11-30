"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { trackPageView } from "@/lib/analytics/meta-events";

/**
 * One Meta Pixel PageView per page the visitor opens (owner, 2026-11-30): the first page,
 * and every move after it (links, back and forward), as the address changes. Meta's own
 * page-change tracking is off (see metaPixelScript), so nothing is counted twice. Rendered
 * by the root layout only when the pixel is on.
 */
export function MetaPixelPageViews() {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  useEffect(() => {
    trackPageView(query ? `${pathname}?${query}` : pathname);
  }, [pathname, query]);
  return null;
}
