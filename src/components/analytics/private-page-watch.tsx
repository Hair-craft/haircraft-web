"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { signalPage } from "@/lib/analytics/page-signal";

/**
 * On every page, on the first load and when moving within the shop without a reload (the
 * consultant's review, 2026-12-01): Tag Manager gets `hc_page` (see page-signal.ts) and
 * Microsoft Clarity is stopped on a private page. Meta's own events already skip private
 * pages (isPrivatePage). Only with consent: without it none of these trackers runs.
 */
export function PrivatePageWatch() {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  useEffect(() => signalPage(), [pathname, query]);
  return null;
}
