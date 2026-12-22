"use client";

import Image from "next/image";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import type { ReviewPhoto } from "../../lib/pdp/types";

interface Props {
  items: ReviewPhoto[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

/** Full-size view of a customer photo/video, with the review it came from. Esc closes, ←/→ step. */
export default function ReviewMediaLightbox({ items, index, onIndexChange, onClose }: Props) {
  const item = items[index];
  const count = items.length;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft" && count > 1) onIndexChange((index - 1 + count) % count);
      if (event.key === "ArrowRight" && count > 1) onIndexChange((index + 1) % count);
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [index, count, onIndexChange, onClose]);

  if (!item) return null;
  const { review } = item;

  const navButton = (direction: -1 | 1) => (
    <button
      type="button"
      onClick={() => onIndexChange((index + direction + count) % count)}
      aria-label={direction === -1 ? "Previous" : "Next"}
      className={`absolute top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-0 bg-black/60 text-paper hover:bg-black/80 ${direction === -1 ? "left-3" : "right-3"}`}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path
          d={direction === -1 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Customer photo"
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/85 p-0 sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative flex h-full w-full max-w-5xl flex-col overflow-hidden bg-[#111] sm:h-auto sm:max-h-[90vh] lg:flex-row"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="relative flex min-h-0 flex-1 items-center justify-center bg-black lg:aspect-square lg:flex-none lg:basis-[62%]">
          {item.kind === "video" ? (
            <video key={item.url} src={item.url} controls autoPlay playsInline className="max-h-full w-full" />
          ) : (
            <div className="relative h-full min-h-[50vh] w-full lg:min-h-0">
              <Image key={item.url} src={item.url} alt={`Photo from ${review.author}'s review`} fill sizes="(min-width: 1024px) 620px, 100vw" className="object-contain" />
            </div>
          )}
          {count > 1 && navButton(-1)}
          {count > 1 && navButton(1)}
        </div>

        <div className="flex flex-col gap-3 overflow-y-auto p-5 lg:flex-1 lg:p-7">
          <div className="flex items-center justify-between gap-4">
            <span className="font-heading text-lg font-semibold text-paper">{review.author}</span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-transparent text-paper hover:border-white/60"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          {review.verified && <span className="font-heading text-xs font-semibold text-paper/70">Verified Buyer</span>}
          <span className="font-sans text-lg tracking-[0.15em] text-paper" aria-label={`${review.rating} out of 5 stars`}>
            {"★".repeat(review.rating)}
            <span className="text-paper/25">{"★".repeat(5 - review.rating)}</span>
          </span>
          {review.title && <h3 className="m-0 font-heading text-lg font-semibold text-paper">{review.title}</h3>}
          {review.text && <p className="m-0 font-sans text-[15px] leading-relaxed text-paper/85">{review.text}</p>}
          {count > 1 && (
            <span className="mt-auto pt-2 font-sans text-xs text-paper/50">
              {index + 1} / {count}
            </span>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
