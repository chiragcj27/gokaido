// Company and contact details shared by the legal pages (/privacy-policy,
// /terms-of-service, /cookie-policy). Adapted from the client's lawyer-drafted
// "Privacy Policy" and "Terms and Conditions" (dated 22-06-2026), which cover
// both the website and the Gokaido app; these pages are the website-only versions.
//
// `null` = the client hasn't supplied it yet. It renders as "To be updated" and
// is tracked in DUMMY_DATA.md. Fill these in before launch.

export const LEGAL_LAST_UPDATED = "5 December 2026";

export const COMPANY = {
  name: "Gokaido Sports Private Limited",
  cin: "U36999GJ2022PTC131482",
  director: "Mr. Mitesh Thakkar",
  registeredOffice: "136-B Deccan, Chowpatty Chambers, Churchgate, Mumbai, Maharashtra 400004, India",
} as const;

export interface LegalContact {
  /** Customer support inbox (orders, cancellations, returns). */
  supportEmail: string | null;
  /** Inbox for privacy requests and grievances; the Grievance Officer's. */
  grievanceEmail: string | null;
  phone: string | null;
  grievanceOfficer: string | null;
  workingHours: string | null;
}

// Support email and phone are the ones the site already shows in the footer and
// on /contact-us; the client still has to confirm them for the legal pages.
export const LEGAL_CONTACT: LegalContact = {
  supportEmail: "gokaidoorders@gmail.com",
  grievanceEmail: null,
  phone: "+91-9820585200",
  grievanceOfficer: null,
  workingHours: null,
};

/** Bare host of the storefront ("www.example.com"), as the legal text names "the Website". */
export function siteDomain(): string {
  const url = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

export const LEGAL_PAGES = [
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/terms-of-service", label: "Terms of Service" },
  { href: "/cookie-policy", label: "Cookie Policy" },
] as const;
