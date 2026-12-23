/**
 * The one place for site-wide facts: name, contact and social links.
 * Components read from here; leave a social entry empty ("") and its icon
 * disappears everywhere it is rendered.
 */

export const SITE_NAME = "Wedoura";

export const SITE_TAGLINE = "Wedding vendors across India";

/** Absolute origin for canonicals, OG images and the sitemap. */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/** Shown on /contact and in structured data. */
export const SITE_EMAIL = "hello@wedoura.com";

/** The team's WhatsApp in international digits (e.g. 919876543210). Empty until the client
 *  confirms it; help links then use SITE_EMAIL instead. */
export const SITE_WHATSAPP = "";

export const HELP_LINK = SITE_WHATSAPP
  ? { href: `https://wa.me/${SITE_WHATSAPP}`, label: "WhatsApp us" }
  : { href: `mailto:${SITE_EMAIL}`, label: "Email us" };

/** Empty until the client confirms the Wedoura profile links (for example
 *  "https://www.instagram.com/wedoura"); an empty entry is hidden everywhere
 *  (footer, structured data). */
export const SOCIALS: { label: string; href: string }[] = [
  { label: "Instagram", href: "" },
  { label: "Pinterest", href: "" },
  { label: "YouTube", href: "" },
].filter((s) => s.href !== "");

export const absoluteUrl = (path: string) => new URL(path, SITE_URL).toString();
