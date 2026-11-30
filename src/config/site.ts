/**
 * Public identity of the business: used by the footer and by the Organization structured data,
 * so what visitors see and what search engines read always match.
 */
export const CONTACT = {
  email: "support@yare.ng",
  phoneDisplay: "+234 706 736 3653",
  /** E.164, used for wa.me links, the support bot's WhatsApp hand-off and schema.org. */
  phoneE164: "+2347067363653",
  city: "Port Harcourt",
  region: "Rivers",
  countryCode: "NG",
};

export type SocialNetwork = "Facebook" | "Instagram" | "Twitter" | "LinkedIn" | "WhatsApp" | "Telegram";

export const SOCIAL_LINKS: Array<{ network: SocialNetwork; href: string }> = [
  { network: "Facebook", href: "https://facebook.com/yarehub" },
  { network: "Instagram", href: "https://instagram.com/yarehub" },
  { network: "Twitter", href: "https://twitter.com/yarehub" },
  { network: "LinkedIn", href: "https://linkedin.com/company/yarehub" },
  { network: "WhatsApp", href: `https://wa.me/${CONTACT.phoneE164.replace(/\D/g, "")}` },
  { network: "Telegram", href: "https://t.me/yarehub" },
];

/** Profiles that identify the organisation (schema.org sameAs). Chat links are not profiles. */
export const SAME_AS = SOCIAL_LINKS.filter((s) => s.network !== "WhatsApp" && s.network !== "Telegram").map((s) => s.href);

/** Official WhatsApp support link, optionally with a pre-filled message. */
export const whatsappLink = (message?: string) =>
  `https://wa.me/${CONTACT.phoneE164.replace(/\D/g, "")}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
