"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { consentFrom } from "@/lib/analytics/consent";
import { isPrivatePage } from "@/lib/analytics/meta-events";
import { cleanPageUrl } from "@/lib/analytics/meta-relay";

type Clarity = (...args: unknown[]) => void;

/**
 * On every page, also when moving within the shop without a reload (the consultant's
 * review, 2026-12-01: private pages kept out of Meta, GA4 and Clarity):
 * - Microsoft Clarity is stopped on the first private page (hair-concern, search, account,
 *   sign-in, or an address with private details) and stays off until the next full page
 *   load, so nothing from that page can ever be uploaded (pausing could hold it and send it
 *   after resuming);
 * - Google Tag Manager gets `hc_page` with `page_private` true or false, for its GA4 tags
 *   to leave private pages out (a setting in Tag Manager, by the tracking consultant).
 * Meta's own events already skip private pages (isPrivatePage). Only with consent: without
 * it none of these trackers is running.
 */
export function PrivatePageWatch() {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  useEffect(() => {
    if (consentFrom(document.cookie) !== "granted") return;
    const page = query ? `${pathname}?${query}` : pathname;
    const isPrivate = isPrivatePage(page);
    const clarity = (window as { clarity?: Clarity }).clarity;
    if (isPrivate && typeof clarity === "function") clarity("stop");
    const layer = (window as { dataLayer?: unknown[] }).dataLayer;
    // page_location: the address GA4 may use (private pages as one neutral address).
    if (Array.isArray(layer))
      layer.push({
        event: "hc_page",
        page_private: isPrivate,
        page_location: isPrivate
          ? `${location.origin}/private-page`
          : cleanPageUrl(new URL(location.href)),
      });
  }, [pathname, query]);
  return null;
}
