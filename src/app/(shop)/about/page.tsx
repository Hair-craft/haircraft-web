import { withSavedSeo } from "@/lib/api/seo";
import type { Metadata } from "next";
import { InfoPage } from "@/components/info/info-page";
import { aboutContent } from "@/content/about";

// The SEO Manager's text for this page wins (owner, 2026-12-28).
export function generateMetadata(): Promise<Metadata> {
  return withSavedSeo("page:about", {
    title: "About us",
    description:
      "Hair Craft, owned and operated by House of Jana Ventures Pvt. Ltd. in Kolkata, sells human hair extensions, toppers, wigs and hair patches across India.",
    alternates: { canonical: "/about" },
  });
}

/** `/about`: Hair Craft's story. */
export default function AboutPage() {
  return (
    <InfoPage slug="about" eyebrow="Our story" title="About Hair Craft" content={aboutContent} />
  );
}
