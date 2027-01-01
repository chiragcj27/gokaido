// Products this device has opened, newest first (localStorage, slugs only:
// names, prices and stock are fetched fresh when they're shown). Never sent to
// the account. Browser-only: call from effects/handlers.

const KEY = "gokaido:recently-viewed";
const MAX = 12;

export function readRecentlyViewed(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((v) => typeof v === "string").slice(0, MAX) : [];
  } catch {
    return [];
  }
}

export function addRecentlyViewed(slug: string): void {
  try {
    const rest = readRecentlyViewed().filter((s) => s !== slug);
    localStorage.setItem(KEY, JSON.stringify([slug, ...rest].slice(0, MAX)));
  } catch {
    // storage unavailable — nothing is remembered
  }
}
