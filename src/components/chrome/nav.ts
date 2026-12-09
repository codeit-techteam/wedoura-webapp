/** Public navigation, from the client's homepage header. */
export const NAV_LEFT = [
  { href: "/vendors", label: "Find vendors" },
  { href: "/#how", label: "How it works" },
  { href: "/soulmates", label: "Soulmates" },
  { href: "/honeymoon", label: "Honeymoon" },
] as const;

export const NAV_RIGHT = [
  { href: "/real-weddings", label: "Real weddings" },
  { href: "/blogs", label: "Journal" },
] as const;

/** Primary header CTA — matches the home HTML. */
export const NAV_CTA = { href: "/#plan", label: "Free planning help" } as const;

/** Vendor signup — footer / mobile, not the desktop header CTA. */
export const NAV_LIST = { href: "/list-your-business", label: "List your business" } as const;

export const NAV_LINKS = [...NAV_LEFT, ...NAV_RIGHT, NAV_CTA, NAV_LIST] as const;
