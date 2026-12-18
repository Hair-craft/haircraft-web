import type { Metadata } from "next";
import { InfoPage } from "@/components/info/info-page";
import { termsContent } from "@/content/terms";
import { getShopPolicies } from "@/lib/api/shop";

export const metadata: Metadata = {
  title: "Terms of use",
  description:
    "The terms for buying from Hair Craft and using our website: your account, orders and payment, delivery, returns and refunds, and reviews.",
  alternates: { canonical: "/terms" },
};

/** `/terms` */
export default async function TermsPage() {
  const policies = await getShopPolicies();
  return (
    <InfoPage
      slug="terms"
      eyebrow="Policies"
      title="Terms of use"
      content={termsContent(policies)}
    />
  );
}
