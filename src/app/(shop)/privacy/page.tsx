import { withSavedSeo } from "@/lib/api/seo";
import type { Metadata } from "next";
import { InfoPage } from "@/components/info/info-page";
import { privacyContent } from "@/content/privacy";

// The SEO Manager's text for this page wins (owner, 2026-12-28).
export function generateMetadata(): Promise<Metadata> {
  return withSavedSeo("page:privacy", {
    title: "Privacy policy",
    description:
      "What personal data Hair Craft collects, why, who we share it with, and your rights.",
    alternates: { canonical: "/privacy" },
  });
}

/** `/privacy` */
export default function PrivacyPage() {
  return (
    <InfoPage slug="privacy" eyebrow="Policies" title="Privacy policy" content={privacyContent()} />
  );
}
