/**
 * DRAFT — OWNER TO CONFIRM: who runs the shop and how to reach them, used by
 * Contact, the privacy policy and the terms. Indian e-commerce rules ask for
 * the seller's legal name, address and contact details, and a grievance
 * officer; anything left `null` is simply not shown until it is filled in.
 * The S16 launch checklist blocks opening until every field is set.
 */
export interface Business {
  /** The name customers know. */
  tradingName: string;
  /**
   * The company's name as customers read it everywhere (pages, footer, structured
   * data), e.g. "House of Jana Ventures Pvt. Ltd." (owner, 2026-12-18).
   */
  legalName: string | null;
  /**
   * The full name on the company register, shown only with the CIN, where the
   * company is identified for statutory or legal verification (owner, 2026-12-18).
   */
  registeredName: string | null;
  /** Registered address, one line per entry. */
  address: string[] | null;
  /** The address on Google Maps (shown as a link, e.g. while there is no written address). */
  mapUrl: string | null;
  /** The company's Corporate Identification Number. */
  cin: string | null;
  gstin: string | null;
  email: string;
  /** International format, e.g. "+919876543210". */
  phone: string | null;
  /** WhatsApp number in international format, if it differs or is used. */
  whatsapp: string | null;
  /**
   * WhatsApp's own chat link (wa.me/message/…), from WhatsApp Business →
   * Short link. Used by the floating WhatsApp button and the Contact page;
   * preferred over a number.
   */
  whatsappChat: string | null;
  /** When messages and calls are answered. */
  hours: string;
  /** How soon we reply. */
  replyTime: string;
  /**
   * The grievance officer (Consumer Protection (E-Commerce) Rules 2020, rule
   * 4(4)). `null` until management appoints one (2026-12-17: not yet
   * appointed): the pages then name customer support for complaints and never
   * claim an officer exists.
   */
  grievanceOfficer: {
    name: string;
    designation: string;
    email: string;
    phone: string | null;
  } | null;
  /** Where complaints go while no officer is named (and alongside one). */
  complaints: { email: string; phone: string | null };
  /** Instagram, Facebook, YouTube… profile addresses (search engines link them to the shop). */
  socialProfiles: string[];
}

export const business: Business = {
  tradingName: "Hair Craft",
  // Owner, 2026-12-18: "Pvt. Ltd." everywhere customers read it; the full registered name beside the CIN.
  legalName: "House of Jana Ventures Pvt. Ltd.",
  registeredName: "House of Jana Ventures Private Limited",
  // Owner, 2026-11-06.
  address: [
    "7th Floor, Auto Mall, Unit 709",
    "Action Area IID, New Town",
    "Kolkata, West Bengal 700161",
  ],
  mapUrl:
    "https://maps.google.com/maps?vet=10CAAQoqAOahcKEwjIsO-mnuuXAxUAAAAAHQAAAAAQBQ..i&udm&fvr=1&pvq=Cg0vZy8xMXlxcm54ajBfIhMKDWhvdXNlIG9mIGphbmEQAhgDiQH_mhf0DOltnQ&lqi=Cg1ob3VzZSBvZiBqYW5hSJ-AufravYCACFolEAAQARACGAAYARgCIg1ob3VzZSBvZiBqYW5hKggIAhAAEAEQApIBGGhhaXJfZXh0ZW5zaW9uc19zdXBwbGllcg&cs=1&um=1&ie=UTF-8&fb=1&gl=in&sa=X&ftid=0x39f89fded047d143:0x9d6de90cf4179aff",
  cin: "U32904WB2024PTC273691",
  gstin: null,
  email: "contact@haircraft.in",
  phone: "+919903411497",
  whatsapp: null,
  whatsappChat: "https://wa.me/message/5EXU5MQ2N5Y3B1",
  hours: "Monday to Saturday, 10 am to 6 pm (IST)",
  replyTime: "We reply within one working day.",
  // Not yet appointed (owner, 2026-12-17): fill in name, designation, email and phone once approved.
  grievanceOfficer: null,
  complaints: { email: "contact@haircraft.in", phone: "+919903411497" },
  socialProfiles: [
    "https://www.instagram.com/hair.craftindia/",
    "https://www.facebook.com/profile.php?id=61594478737855",
  ],
};

/** "Hair Craft, owned and operated by …": the seller as customers should read it. */
/**
 * Ends a sentence after a name with one full stop: "Pvt. Ltd." already ends in one, so it
 * isn't doubled to "Pvt. Ltd.." (launch audit, 2026-12-19).
 */
export function endSentence(text: string): string {
  return /\.$/.test(text) ? text : `${text}.`;
}

export function ownedBy(b: Business = business): string {
  return b.legalName && b.legalName !== b.tradingName
    ? `${b.tradingName}, owned and operated by ${b.legalName}`
    : b.tradingName;
}

/** "Hair Craft" or "Hair Craft (House of Jana Ventures Pvt. Ltd.)". */
export function sellerName(b: Business = business): string {
  return b.legalName && b.legalName !== b.tradingName
    ? `${b.tradingName} (${b.legalName})`
    : b.tradingName;
}

/** "CIN U32…, registered as House of Jana Ventures Private Limited": the company as on its register. */
export function registration(b: Business = business): string | null {
  if (!b.cin) return null;
  return b.registeredName && b.registeredName !== b.legalName
    ? `registered as ${b.registeredName}, CIN ${b.cin}`
    : `CIN ${b.cin}`;
}
