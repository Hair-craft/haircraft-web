import { business } from "./business";
import type { InfoContent } from "./types";

/**
 * DRAFT — OWNER TO CONFIRM: Hair Craft's story. The first two paragraphs also
 * appear in the home page's "Our story". No claims about founders, years in
 * business or manufacturing are made until the owner provides them.
 */
export const story = {
  heading: "Crafted for the way you wear your hair",
  paragraphs: [
    "Hair Craft started with a simple idea: hair extensions should feel like your own hair, not a costume. So we choose real human hair, in lengths, shades and textures that suit Indian hair, and finish every piece with care.",
    "Whether you want a little volume for a wedding or a whole new look every day, we're here to help you find it, and to make you feel confident wearing it.",
  ],
};

/**
 * The About page (owner's brief, 2026-12-17): who the brand belongs to, what it sells and how it
 * looks after customers. No years in business, manufacturing, certifications, awards, customer
 * numbers or testimonials are claimed until management provides them.
 */
export const aboutContent: InfoContent = {
  intro: `${business.tradingName} is a premium human hair solutions brand owned and operated by ${business.legalName ?? business.tradingName}, based in Kolkata, India. We specialise in human hair extensions, hair toppers, wigs, volumizers, hair patches and complementary hair accessories, designed to help you achieve natural-looking hair with confidence.`,
  sections: [
    {
      id: "company",
      heading: "Our brand and company",
      blocks: [
        `${business.tradingName} is the name you shop with; ${business.legalName ?? business.tradingName} is the registered company that sells to you, issues your invoice and handles your orders${business.cin ? ` (CIN ${business.cin})` : ""}. Our office is at ${business.address ? business.address.join(", ") : "Kolkata, West Bengal"}.`,
        story.paragraphs[0],
      ],
    },
    {
      id: "range",
      heading: "What we offer",
      blocks: [
        {
          list: [
            "**Hair extensions**, including clip-ins, for length and volume",
            "**Hair toppers and volumizers** for thinning hair or extra fullness at the crown",
            "**Wigs and hair patches** for a complete or partial change",
            "**Hair accessories** to wear and look after your hair (these are not made of human hair unless their description says so)",
          ],
        },
        "Each product page lists its length, shade, texture and what it's made of, with photos.",
      ],
    },
    {
      id: "promise",
      heading: "Quality and care",
      blocks: [
        {
          list: [
            "**Human hair** in our hair pieces, which looks, feels and moves like your own, and can be washed and styled.",
            "**Checked by hand** before every order leaves us.",
            "**Honest help** choosing a length, shade and texture. Ask us before you buy.",
          ],
        },
        story.paragraphs[1],
      ],
    },
    {
      id: "shopping",
      heading: "Shopping with us",
      blocks: [
        "We sell directly to you through this website, with secure online payments through Razorpay and tracked delivery across India. If something arrives defective, damaged or wrong, we collect it free and replace it or refund you; see our [Return & refund policy](/returns).",
      ],
    },
    {
      id: "talk",
      heading: "Talk to us",
      blocks: [
        "Not sure what suits you? [Contact us](/contact) with a photo of your hair and we'll suggest a match, or [browse the collection](/shop).",
      ],
    },
  ],
};
