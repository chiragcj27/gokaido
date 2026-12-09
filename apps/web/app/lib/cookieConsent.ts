// Cookie consent, stored per browser in localStorage. The banner (components/CookieConsent)
// writes it; anything that sets optional cookies (GA4, GTM, Meta Pixel, …) must check it first:
//
//   whenConsented("analytics", () => loadGa4());
//
// Strictly necessary storage (sign-in, bag, checkout) needs no consent and isn't recorded here.
// Bump CONSENT_VERSION when the categories or the tools behind them change materially, so
// everyone is asked again.

export type ConsentCategory = "analytics" | "marketing";

export interface CookieConsent {
  analytics: boolean;
  marketing: boolean;
  version: number;
  /** ISO timestamp of the choice, kept as the record of consent. */
  decidedAt: string;
}

export const CONSENT_STORAGE_KEY = "gokaido:cookie-consent";
const CONSENT_VERSION = 1;
const CHANGE_EVENT = "gokaido:consent-change";
const OPEN_EVENT = "gokaido:open-cookie-settings";

/** The saved choice, or null if the visitor hasn't chosen yet (or chose under an older version). */
export function getConsent(): CookieConsent | null {
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CookieConsent;
    return parsed.version === CONSENT_VERSION ? parsed : null;
  } catch {
    return null;
  }
}

export function saveConsent(choice: Pick<CookieConsent, ConsentCategory>): CookieConsent {
  const consent: CookieConsent = { ...choice, version: CONSENT_VERSION, decidedAt: new Date().toISOString() };
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(consent));
  } catch {
    // localStorage unavailable (private browsing): the choice holds for this page view only.
  }
  window.dispatchEvent(new CustomEvent<CookieConsent>(CHANGE_EVENT, { detail: consent }));
  return consent;
}

export function hasConsent(category: ConsentCategory): boolean {
  return getConsent()?.[category] === true;
}

/** Runs `fn` once consent for `category` exists, now or after the visitor grants it. Returns an unsubscribe. */
export function whenConsented(category: ConsentCategory, fn: () => void): () => void {
  if (hasConsent(category)) {
    fn();
    return () => {};
  }
  const onChange = (e: Event) => {
    if ((e as CustomEvent<CookieConsent>).detail[category]) {
      window.removeEventListener(CHANGE_EVENT, onChange);
      fn();
    }
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

/** Reopens the banner on its preferences view (footer "Cookie Settings", cookie policy page). */
export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onOpenCookieSettings(fn: () => void): () => void {
  window.addEventListener(OPEN_EVENT, fn);
  return () => window.removeEventListener(OPEN_EVENT, fn);
}
