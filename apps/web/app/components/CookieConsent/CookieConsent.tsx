"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { getConsent, onOpenCookieSettings, openCookieSettings, saveConsent } from "../../lib/cookieConsent";

type View = "closed" | "banner" | "preferences";

const CATEGORIES = [
  {
    key: "necessary",
    title: "Strictly necessary",
    body: "Keep you signed in, remember your bag and make checkout and payment work. These can't be switched off.",
  },
  {
    key: "analytics",
    title: "Analytics",
    body: "Help us understand how the site is used, such as which pages are visited, so we can improve it.",
  },
  {
    key: "marketing",
    title: "Marketing",
    body: "Used to show you relevant Gokaido offers and adverts on other sites, and to measure how they perform.",
  },
] as const;

const PRIMARY =
  "inline-flex h-11 cursor-pointer items-center justify-center rounded-lg border border-red bg-red px-5 font-heading text-xs font-bold tracking-[0.06em] text-white uppercase transition-colors hover:bg-transparent focus-visible:bg-transparent";
const SECONDARY =
  "inline-flex h-11 cursor-pointer items-center justify-center rounded-lg border border-paper/30 bg-transparent px-5 font-heading text-xs font-bold tracking-[0.06em] text-paper uppercase transition-colors hover:border-paper hover:bg-paper hover:text-ink focus-visible:border-paper";

function Toggle({
  id,
  checked,
  disabled,
  onChange,
  label,
}: {
  id: string;
  checked: boolean;
  disabled?: boolean;
  onChange?: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full border-0 p-0 transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
        checked ? "bg-red" : "bg-paper/20"
      }`}
    >
      <span
        aria-hidden
        className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-5" : ""
        }`}
      />
    </button>
  );
}

/**
 * Cookie consent banner, rendered once in the root layout. Shows on the first visit (bottom-left
 * card on desktop so it clears the WhatsApp button, full-width sheet on phones) until the visitor
 * accepts, rejects or saves preferences; "Cookie Settings" in the footer reopens it. Non-modal:
 * the page stays usable behind it. The choice lives in lib/cookieConsent.ts.
 */
export default function CookieConsent() {
  const [view, setView] = useState<View>("closed");
  const [hasChoice, setHasChoice] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // Read after mount: localStorage isn't available on the server.
  useEffect(() => {
    const saved = getConsent();
    if (saved) {
      setHasChoice(true);
      setAnalytics(saved.analytics);
      setMarketing(saved.marketing);
    } else {
      setView("banner");
    }
    return onOpenCookieSettings(() => {
      const current = getConsent();
      setAnalytics(current?.analytics ?? false);
      setMarketing(current?.marketing ?? false);
      setView("preferences");
    });
  }, []);

  // Opened on request (footer button): move focus in so keyboard users land on it.
  useEffect(() => {
    if (view === "preferences") panelRef.current?.focus();
  }, [view]);

  useEffect(() => {
    if (view === "closed" || !hasChoice) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setView("closed");
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, hasChoice]);

  if (view === "closed") return null;

  const decide = (choice: { analytics: boolean; marketing: boolean }) => {
    saveConsent(choice);
    setAnalytics(choice.analytics);
    setMarketing(choice.marketing);
    setHasChoice(true);
    setView("closed");
  };

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-consent-title"
      tabIndex={-1}
      className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-[45] max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-2xl border border-paper/15 bg-panel/95 p-5 text-paper shadow-[0_20px_60px_rgba(0,0,0,0.6)] outline-none backdrop-blur-md sm:inset-x-auto sm:left-6 sm:bottom-6 sm:w-[min(28rem,calc(100vw-3rem))] sm:p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id="cookie-consent-title" className="m-0 font-heading text-base font-extrabold tracking-[0.02em] uppercase">
          {view === "banner" ? "We value your privacy" : "Cookie preferences"}
        </h2>
        {hasChoice && (
          <button
            type="button"
            onClick={() => setView("closed")}
            aria-label="Close"
            className="-mt-1 -mr-1 cursor-pointer border-0 bg-transparent p-1 text-xl leading-none text-paper/60 hover:text-paper"
          >
            ×
          </button>
        )}
      </div>

      {view === "banner" ? (
        <>
          <p className="mt-3 mb-0 font-sans text-sm leading-relaxed text-paper/70">
            We use essential cookies to keep you signed in, remember your bag and run checkout. With your permission,
            we&rsquo;d also like to use analytics and marketing cookies to improve the site and show you relevant
            offers. Read our{" "}
            <Link href="/cookie-policy" className="text-paper underline decoration-red underline-offset-2 hover:text-red">
              Cookie Policy
            </Link>
            .
          </p>
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <button type="button" className={SECONDARY} onClick={() => decide({ analytics: false, marketing: false })}>
              Reject all
            </button>
            <button type="button" className={PRIMARY} onClick={() => decide({ analytics: true, marketing: true })}>
              Accept all
            </button>
          </div>
          <button
            type="button"
            onClick={() => setView("preferences")}
            className="mt-3 w-full cursor-pointer border-0 bg-transparent p-1 font-heading text-[11px] font-bold tracking-[0.08em] text-paper/70 uppercase underline-offset-4 hover:text-paper hover:underline"
          >
            Manage preferences
          </button>
        </>
      ) : (
        <>
          <p className="mt-3 mb-0 font-sans text-sm leading-relaxed text-paper/70">
            Choose which cookies we may use. You can change this at any time from &ldquo;Cookie Settings&rdquo; at the
            bottom of every page.
          </p>
          <ul className="m-0 mt-4 flex list-none flex-col divide-y divide-paper/10 rounded-xl border border-paper/10 p-0">
            {CATEGORIES.map((c) => {
              const id = `cookie-toggle-${c.key}`;
              const checked = c.key === "necessary" ? true : c.key === "analytics" ? analytics : marketing;
              const set = c.key === "analytics" ? setAnalytics : c.key === "marketing" ? setMarketing : undefined;
              return (
                <li key={c.key} className="flex items-start gap-4 p-4">
                  <div className="flex-1">
                    <label htmlFor={id} className="font-heading text-sm font-bold">
                      {c.title}
                      {c.key === "necessary" && (
                        <span className="ml-2 font-sans text-[11px] font-normal text-paper/45">Always on</span>
                      )}
                    </label>
                    <p className="m-0 mt-1 font-sans text-xs leading-relaxed text-paper/55">{c.body}</p>
                  </div>
                  <Toggle id={id} label={c.title} checked={checked} disabled={c.key === "necessary"} onChange={set} />
                </li>
              );
            })}
          </ul>
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <button type="button" className={SECONDARY} onClick={() => decide({ analytics, marketing })}>
              Save choices
            </button>
            <button type="button" className={PRIMARY} onClick={() => decide({ analytics: true, marketing: true })}>
              Accept all
            </button>
          </div>
          <p className="mt-3 mb-0 text-center font-sans text-xs text-paper/45">
            More details in our{" "}
            <Link href="/cookie-policy" className="underline hover:text-paper">
              Cookie Policy
            </Link>
            .
          </p>
        </>
      )}
    </div>
  );
}

/** "Cookie Settings" trigger for server-rendered places (footer, cookie policy page). */
export function CookieSettingsButton({ className, children = "Cookie Settings" }: { className?: string; children?: ReactNode }) {
  return (
    <button type="button" className={className} onClick={openCookieSettings}>
      {children}
    </button>
  );
}
