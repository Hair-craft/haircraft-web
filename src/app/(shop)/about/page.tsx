import type { Metadata } from "next";
import { InfoPage } from "@/components/info/info-page";
import { aboutContent } from "@/content/about";

export const metadata: Metadata = {
  title: "About Hair Craft",
  description:
    "Hair Craft, owned and operated by House of Jana Ventures Private Limited in Kolkata, sells human hair extensions, toppers, wigs, volumizers and hair patches across India.",
  alternates: { canonical: "/about" },
};

/** `/about`: Hair Craft's story. */
export default function AboutPage() {
  return (
    <InfoPage slug="about" eyebrow="Our story" title="About Hair Craft" content={aboutContent} />
  );
}
