"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { signalPage } from "@/lib/analytics/page-signal";
import { startTrackers, type TrackerSnippet } from "@/lib/analytics/trackers";

/**
 * On every page, on the first load and when moving within the shop without a reload (the
 * consultant's review): a visitor who accepted tracking but arrived on a private page (where
 * the layout loads no tracker) gets them once they reach an approved page; Tag Manager gets
 * `hc_page` (page-signal.ts) and Microsoft Clarity is stopped on a private page. Meta's own
 * events already skip private pages. Only with consent.
 */
export function PrivatePageWatch({ snippets }: { snippets: TrackerSnippet[] }) {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  useEffect(() => {
    if (startTrackers(snippets)) return; // just started: it signalled this page itself
    signalPage();
  }, [pathname, query, snippets]);
  return null;
}
