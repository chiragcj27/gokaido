"use client";

// Refer & Earn: the customer's code + share link, how the bonus works, and the
// friends who signed up with it. Rules: apps/api/src/utils/rewardPoints.ts
// (bonus to the referrer only, once the friend pays for an order above the
// minimum; usable once that order ships). No Figma frame yet — built in the
// account area's existing panel style.

import { useState } from "react";
import { formatPoints, referralLink, useReferrals, type ReferralDashboard } from "../../lib/rewards";
import { ErrorText, Panel, PanelTitle, formatDate, formatPrice, outlineButtonClass, primaryButtonClass } from "./ui";

const STATUS: Record<ReferralDashboard["referrals"][number]["status"], { label: string; className: string }> = {
  pending: { label: "Signed up", className: "text-paper/50" },
  qualified: { label: "Ordered · points pending", className: "text-paper/80" },
  completed: { label: "Points earned", className: "text-gold" },
};

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard?.writeText(text).then(
          () => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          },
          () => {},
        )
      }
      className={outlineButtonClass}
    >
      {copied ? "Copied!" : label}
    </button>
  );
}

function Stat({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <Panel className="flex flex-col gap-2">
      <span className="font-sans text-[0.65rem] tracking-[0.06em] text-paper/50 uppercase">{label}</span>
      <span className={`font-heading text-2xl font-extrabold ${accent ? "text-gold" : "text-paper"}`}>{value}</span>
    </Panel>
  );
}

export default function ReferTab() {
  const { data, error } = useReferrals();

  if (error) return <ErrorText>{error}</ErrorText>;
  if (!data) return <p className="m-0 font-sans text-sm text-paper/40">Loading…</p>;

  const code = data.referralCode;
  const link = code ? referralLink(code) : null;
  const message = code
    ? `Join me on GOKAIDO for karate, boxing and taekwondo gear. Sign up with my code ${code}: ${link}`
    : "";

  const share = () => {
    if (navigator.share) {
      navigator.share({ title: "GOKAIDO", text: message }).catch(() => {});
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Panel className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <PanelTitle>Your referral code</PanelTitle>
          <p className="m-0 font-sans text-sm text-paper/60">
            Get {formatPoints(data.bonusPoints)} for every friend who signs up with your code and places an order above{" "}
            {formatPrice(data.minOrderValue)}.
          </p>
        </div>
        {code ? (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded border border-dashed border-gold/60 px-5 py-3 font-heading text-2xl font-extrabold tracking-[0.12em] text-gold">
                {code}
              </span>
              <CopyButton text={code} label="Copy code" />
            </div>
            <div className="flex flex-col gap-2">
              <span className="font-sans text-[0.65rem] tracking-[0.06em] text-paper/50 uppercase">Sign-up link</span>
              <div className="flex flex-wrap items-center gap-3">
                <span className="min-w-0 truncate rounded bg-white/5 px-3 py-2 font-sans text-xs text-paper/70">{link}</span>
                <CopyButton text={link!} label="Copy link" />
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={share} className={`${primaryButtonClass} w-auto! px-6`}>
                Share with friends
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(message)}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`${outlineButtonClass} inline-flex items-center`}
              >
                Share on WhatsApp
              </a>
            </div>
          </>
        ) : (
          <p className="m-0 font-sans text-sm text-paper/50">Your referral code isn&apos;t ready yet. Please check back later.</p>
        )}
      </Panel>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Friends joined" value={data.totalReferrals.toLocaleString("en-IN")} />
        <Stat label="Points earned" value={data.totalPointsEarned.toLocaleString("en-IN")} accent />
        <Stat label="Pending" value={data.pendingPoints.toLocaleString("en-IN")} />
      </div>

      <Panel className="flex flex-col gap-4">
        <PanelTitle>How it works</PanelTitle>
        <ol className="m-0 flex list-decimal flex-col gap-2 pl-5 font-sans text-sm leading-relaxed text-paper/70">
          <li>Share your code or link. Your friend enters the code when they sign up.</li>
          <li>
            When they pay for an order above {formatPrice(data.minOrderValue)}, {formatPoints(data.bonusPoints)} are added
            to your account as pending.
          </li>
          <li>Once their order ships, the points are yours to spend on gifts at checkout.</li>
        </ol>
        <p className="m-0 font-sans text-[0.65rem] text-paper/40">
          The bonus is paid once per friend. If their order is cancelled, the bonus is cancelled too, and their next qualifying
          order counts instead.
        </p>
      </Panel>

      <Panel className="flex flex-col gap-4">
        <PanelTitle>Your referrals</PanelTitle>
        {data.referrals.length === 0 ? (
          <p className="m-0 font-sans text-sm text-paper/50">No one has signed up with your code yet.</p>
        ) : (
          <ul className="m-0 flex list-none flex-col divide-y divide-[#2e2e2e] p-0">
            {data.referrals.map((r, i) => {
              const s = STATUS[r.status];
              return (
                <li key={`${r.createdAt}-${i}`} className="flex items-start justify-between gap-4 py-3">
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-sans text-sm text-paper">{r.refereeName ?? "A friend"}</span>
                    <span className="font-sans text-[0.65rem] text-paper/40">Joined {formatDate(r.createdAt)}</span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-0.5">
                    <span className={`font-heading text-[0.65rem] font-bold tracking-[0.06em] uppercase ${s.className}`}>{s.label}</span>
                    {r.status === "completed" && r.pointsAwarded > 0 && (
                      <span className="font-heading text-sm font-bold text-gold">+{r.pointsAwarded.toLocaleString("en-IN")}</span>
                    )}
                    {r.status === "qualified" && (
                      <span className="font-heading text-sm font-bold text-paper/60">+{data.bonusPoints.toLocaleString("en-IN")}</span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
