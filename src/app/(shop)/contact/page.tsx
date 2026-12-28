import { withSavedSeo } from "@/lib/api/seo";
import type { Metadata } from "next";
import { ContactCards } from "@/components/info/contact-cards";
import { InfoPage } from "@/components/info/info-page";
import { ContactRequestSection } from "@/components/requests/contact-request-section";
import { SocialLinks } from "@/components/layout/social-links";
import { RichText } from "@/components/info/rich-text";
import { business, ownedBy } from "@/content/business";
import { displayPhone, telHref } from "@/lib/info/contact";

// The SEO Manager's text for this page wins (owner, 2026-12-28).
export function generateMetadata(): Promise<Metadata> {
  return withSavedSeo("page:contact", {
    title: "Contact us",
    description:
      "Email, call or WhatsApp Hair Craft, send a request with photos, and find the seller's business details and how to make a complaint.",
    alternates: { canonical: "/contact" },
  });
}

const linkClass =
  "font-medium underline decoration-gold/60 underline-offset-2 hover:decoration-deep";

/** `/contact`: ways to reach us, the request form, the business details and complaints. */
export default function ContactPage() {
  const officer = business.grievanceOfficer;
  const contactFor = officer ?? business.complaints;
  return (
    <InfoPage slug="contact" eyebrow="We're here to help" title="Contact us">
      <p className="mt-6 text-lg leading-relaxed text-muted">
        Questions about an order, a product, or which length and shade would suit you? Get in touch.{" "}
        {business.replyTime}
      </p>
      <ContactCards business={business} />
      <p className="mt-6 text-sm text-muted">
        <span className="font-medium text-deep">Hours:</span> {business.hours}
      </p>
      <p className="mt-2 text-sm text-muted">
        <RichText text="About an order? Include its order number (it's in [My orders](/account/orders)). Many answers are in the [FAQ](/faq)." />
      </p>
      {business.socialProfiles.length > 0 ? (
        <div className="mt-4 flex items-center gap-3" data-testid="contact-social">
          <span className="text-sm font-medium text-deep">Follow us</span>
          <SocialLinks />
        </div>
      ) : null}

      <ContactRequestSection />

      <section aria-labelledby="business" className="mt-12">
        <h2 id="business" className="scroll-mt-28 font-display text-2xl md:text-3xl">
          The business
        </h2>
        <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 leading-relaxed">
          <dt className="text-muted">Seller</dt>
          <dd>{ownedBy()}</dd>
          {business.address ? (
            <>
              <dt className="text-muted">Address</dt>
              <dd>
                <address className="not-italic">
                  {business.address.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </address>
                {business.mapUrl ? (
                  <a
                    href={business.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-block font-semibold underline underline-offset-4 hover:text-gold-ink"
                  >
                    Find us on Google Maps
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : null}
              </dd>
            </>
          ) : null}
          {!business.address && business.mapUrl ? (
            <>
              <dt className="text-muted">Address</dt>
              <dd>
                <a
                  href={business.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline underline-offset-4 hover:text-gold-ink"
                >
                  Find us on Google Maps
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </dd>
            </>
          ) : null}
          {business.registeredName && business.registeredName !== business.legalName ? (
            <>
              <dt className="text-muted">Registered name</dt>
              <dd>{business.registeredName}</dd>
            </>
          ) : null}
          {business.cin ? (
            <>
              <dt className="text-muted">CIN</dt>
              <dd>{business.cin}</dd>
            </>
          ) : null}
          {business.gstin ? (
            <>
              <dt className="text-muted">GSTIN</dt>
              <dd>{business.gstin}</dd>
            </>
          ) : null}
        </dl>
      </section>

      <section aria-labelledby="grievance" className="mt-12">
        <h2 id="grievance" className="scroll-mt-28 font-display text-2xl md:text-3xl">
          {officer ? "Grievance officer" : "Complaints"}
        </h2>
        <p className="mt-4 leading-relaxed text-muted">
          {officer
            ? "If we haven't resolved a complaint about an order or your personal data, you can write to our grievance officer."
            : "If you're unhappy with an order, our service or how we use your personal data, contact our customer support team below and say it's a complaint. You can also send it as a request above, which gives you a reference number to follow it up."}{" "}
          We acknowledge complaints within 48 hours and aim to resolve them within one month.
        </p>
        <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 leading-relaxed">
          {officer ? (
            <>
              <dt className="text-muted">Name</dt>
              <dd>{officer.name}</dd>
              <dt className="text-muted">Designation</dt>
              <dd>{officer.designation}</dd>
            </>
          ) : null}
          <dt className="text-muted">Email</dt>
          <dd>
            <a href={`mailto:${contactFor.email}`} className={linkClass}>
              {contactFor.email}
            </a>
          </dd>
          {contactFor.phone ? (
            <>
              <dt className="text-muted">Phone</dt>
              <dd>
                <a href={telHref(contactFor.phone)} className={linkClass}>
                  {displayPhone(contactFor.phone)}
                </a>
              </dd>
            </>
          ) : null}
        </dl>
      </section>
    </InfoPage>
  );
}
