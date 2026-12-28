import { withSavedSeo } from "@/lib/api/seo";
import type { Metadata } from "next";
import { InfoPage } from "@/components/info/info-page";
import { shippingContent } from "@/content/shipping";
import { getShopPolicies } from "@/lib/api/shop";

// The SEO Manager's text for this page wins (owner, 2026-12-28).
export function generateMetadata(): Promise<Metadata> {
  return withSavedSeo("page:shipping", {
    title: "Shipping and delivery",
    description:
      "Delivery across India in 5–8 business days with tracking: the delivery charge, free delivery threshold and what happens if something goes wrong.",
    alternates: { canonical: "/shipping" },
  });
}

/** `/shipping`: the charge and cash on delivery come from the API's settings (B15). */
export default async function ShippingPage() {
  const policies = await getShopPolicies();
  return (
    <InfoPage
      slug="shipping"
      eyebrow="Help"
      title="Shipping and delivery"
      content={shippingContent(policies)}
    />
  );
}
