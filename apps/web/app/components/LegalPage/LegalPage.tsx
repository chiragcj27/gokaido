import Link from "next/link";
import type { ReactNode } from "react";
import { LEGAL_CONTACT, LEGAL_LAST_UPDATED, LEGAL_PAGES } from "../../lib/legal";

export interface LegalSection {
  /** Anchor id, also used by the table of contents. */
  id: string;
  title: string;
  content: ReactNode;
}

interface LegalPageProps {
  title: string;
  /** This page's own path, to mark it in the policy switcher. */
  href: (typeof LEGAL_PAGES)[number]["href"];
  intro: ReactNode;
  sections: LegalSection[];
}

const CONTAINER = "mx-auto max-w-360 px-4 sm:px-15 lg:px-20";

/** Shared layout of /privacy-policy, /terms-of-service and /cookie-policy. */
export default function LegalPage({ title, href, intro, sections }: LegalPageProps) {
  const toc = (
    <ol className="m-0 flex list-none flex-col gap-2.5 p-0 font-sans text-sm leading-snug text-paper/60">
      {sections.map((s, i) => (
        <li key={s.id} className="flex gap-2">
          <span className="w-5 shrink-0 text-paper/35 tabular-nums">{i + 1}.</span>
          <a href={`#${s.id}`} className="transition-colors hover:text-red focus-visible:text-red">
            {s.title}
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <main className={`${CONTAINER} flex flex-col gap-12 pt-20 pb-24 sm:pt-28 sm:pb-32`}>
      <header className="flex max-w-4xl flex-col gap-4">
        <p className="m-0 font-heading text-[13px] font-bold tracking-[0.08em] text-red uppercase">Legal</p>
        <h1 className="m-0 font-heading text-[clamp(2.25rem,6vw,4.5rem)] leading-[1.05] font-extrabold text-paper uppercase">
          {title}
        </h1>
        <p className="m-0 font-sans text-sm text-paper/50">Last updated: {LEGAL_LAST_UPDATED}</p>
        <div className="font-sans text-base leading-relaxed text-paper/70">{intro}</div>
        <nav aria-label="Policies" className="mt-2 flex flex-wrap gap-2">
          {LEGAL_PAGES.map((p) => (
            <Link
              key={p.href}
              href={p.href}
              aria-current={p.href === href ? "page" : undefined}
              className={`rounded-full border px-4 py-1.5 font-heading text-xs font-bold tracking-[0.06em] uppercase transition-colors ${
                p.href === href
                  ? "border-red bg-red text-white"
                  : "border-paper/20 text-paper/70 hover:border-red hover:text-paper"
              }`}
            >
              {p.label}
            </Link>
          ))}
        </nav>
      </header>

      <div className="grid items-start gap-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
        <aside className="min-w-0 lg:sticky lg:top-[calc(var(--navbar-h)+2rem)] lg:max-h-[calc(100vh-var(--navbar-h)-4rem)] lg:overflow-y-auto">
          <details className="group rounded-xl border border-paper/15 bg-panel p-5 lg:hidden">
            <summary className="cursor-pointer font-heading text-xs font-bold tracking-[0.08em] text-paper uppercase">
              Contents
            </summary>
            <div className="mt-4">{toc}</div>
          </details>
          <div className="hidden lg:block">
            <p className="m-0 mb-4 font-heading text-xs font-bold tracking-[0.08em] text-paper uppercase">Contents</p>
            {toc}
          </div>
        </aside>

        <article className="legal-content min-w-0 max-w-3xl">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`}>
              <h2 id={`${s.id}-title`}>
                <span className="text-red">{i + 1}.</span> {s.title}
              </h2>
              {s.content}
            </section>
          ))}
        </article>
      </div>
    </main>
  );
}

/** Two-or-more-column table; on phones each row stacks into a card, cells labelled by `data-label` (globals.css). */
export function LegalTable({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="legal-table">
      <table>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) =>
                j === 0 ? (
                  <th key={j} scope="row">
                    {cell}
                  </th>
                ) : (
                  <td key={j} data-label={head[j]}>
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A contact value the client hasn't supplied yet shows as "To be updated" (see lib/legal.ts). */
export function Pending({ value, kind }: { value: string | null; kind?: "email" | "phone" }) {
  if (!value) return <em className="text-paper/45">To be updated</em>;
  if (kind === "email") return <a href={`mailto:${value}`}>{value}</a>;
  if (kind === "phone") return <a href={`tel:${value.replace(/[^\d+]/g, "")}`}>{value}</a>;
  return <>{value}</>;
}

/** "write to us at …" — the grievance inbox, or customer support until that exists. */
export function PrivacyEmail() {
  return <Pending value={LEGAL_CONTACT.grievanceEmail ?? LEGAL_CONTACT.supportEmail} kind="email" />;
}

export function SupportEmail() {
  return <Pending value={LEGAL_CONTACT.supportEmail} kind="email" />;
}
