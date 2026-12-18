import type { Metadata } from "next";
import { InfoPage } from "@/components/info/info-page";
import { returnsContent } from "@/content/returns";
import { RETURNS_POLICY_NAME } from "@/content/returns-rules";

export const metadata: Metadata = {
  title: RETURNS_POLICY_NAME,
  description:
    "Free pickup and a replacement or refund for defective, damaged or wrong items, no returns for a change of mind, and full refunds for orders cancelled before they ship.",
  alternates: { canonical: "/returns" },
};

/** `/returns`: returns, refunds, exchanges and cancellations (same URL as before). */
export default function ReturnsPage() {
  return (
    <InfoPage slug="returns" eyebrow="Help" title={RETURNS_POLICY_NAME} content={returnsContent} />
  );
}
