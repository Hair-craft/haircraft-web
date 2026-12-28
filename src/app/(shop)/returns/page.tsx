import { withSavedSeo } from "@/lib/api/seo";
import type { Metadata } from "next";
import { InfoPage } from "@/components/info/info-page";
import { returnsContent } from "@/content/returns";
import { RETURNS_POLICY_NAME } from "@/content/returns-rules";

// The SEO Manager's text for this page wins (owner, 2026-12-28).
export function generateMetadata(): Promise<Metadata> {
  return withSavedSeo("page:returns", {
    title: RETURNS_POLICY_NAME,
    description:
      "Free pickup and a replacement or refund for defective, damaged or wrong items, no change-of-mind returns, and full refunds for orders cancelled before shipping.",
    alternates: { canonical: "/returns" },
  });
}

/** `/returns`: returns, refunds, exchanges and cancellations (same URL as before). */
export default function ReturnsPage() {
  return (
    <InfoPage slug="returns" eyebrow="Help" title={RETURNS_POLICY_NAME} content={returnsContent} />
  );
}
