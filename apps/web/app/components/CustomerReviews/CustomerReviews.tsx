"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ProductReview, ReviewPhoto, ReviewSummary } from "../../lib/pdp/types";
import ReviewMediaLightbox from "./ReviewMediaLightbox";

export interface CustomerReviewsProps {
  summary: ReviewSummary;
  reviews: ProductReview[];
  /** Where "Write a Review" goes. Omitted (sample product) hides the button. */
  writeReviewHref?: string;
}

type SortOption = "highest" | "lowest" | "recent" | "helpful";
type RatingFilter = "all" | 1 | 2 | 3 | 4 | 5;

const SORT_LABELS: Record<SortOption, string> = {
  highest: "Highest Rating",
  lowest: "Lowest Rating",
  recent: "Most Recent",
  helpful: "Most Helpful",
};

function Stars({ rating, size = 14, className = "" }: { rating: number; size?: number; className?: string }) {
  return (
    <div className="flex gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, index) => (
        <svg
          key={index}
          viewBox="0 0 20 20"
          width={size}
          height={size}
          aria-hidden="true"
          className={`${index < Math.round(rating) ? "text-paper/90 lg:text-paper" : "text-paper/15 lg:text-paper/30"} ${className}`}
        >
          <path
            d="M10 1.5l2.6 5.3 5.9.8-4.3 4.1 1 5.8L10 14.7l-5.2 2.8 1-5.8L1.5 7.6l5.9-.8z"
            fill="currentColor"
          />
        </svg>
      ))}
    </div>
  );
}

function ThumbIcon({ down = false }: { down?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" className={down ? "-scale-y-100" : ""}>
      <path
        d="M7 10v10H4V10zm3 10h8.5a2 2 0 0 0 1.94-1.52l1.4-5.6A2 2 0 0 0 19.9 10H14l.8-4.2a1.8 1.8 0 0 0-3.2-1.4L8 9v11z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-paper">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M8 5v14l11-7z" fill="currentColor" />
        </svg>
      </span>
    </span>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="10" height="10" aria-hidden="true">
      <path d="M4 12l5 5L20 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChevronIcon({ direction }: { direction: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <path d={direction === "left" ? "M16 4L7 12l9 8z" : "M8 4l9 8-9 8z"} fill="currentColor" />
    </svg>
  );
}

const DAY = 24 * 60 * 60 * 1000;

function absoluteDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

/** "2 days ago" style, as in the design; older than a year falls back to the date. */
function relativeDate(iso: string, now: number) {
  const days = Math.floor((now - new Date(iso).getTime()) / DAY);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} week${days < 14 ? "" : "s"} ago`;
  if (days < 365) return `${Math.floor(days / 30)} month${days < 60 ? "" : "s"} ago`;
  return absoluteDate(iso);
}

/** Media tile: a photo, or a video's first frame with a play badge. */
function MediaThumb({ item, sizes }: { item: { url: string; kind: "image" | "video" }; sizes: string }) {
  return item.kind === "video" ? (
    <>
      <video src={`${item.url}#t=0.1`} preload="metadata" muted playsInline className="h-full w-full object-cover" />
      <PlayIcon />
    </>
  ) : (
    <Image src={item.url} alt="" fill sizes={sizes} className="object-cover" />
  );
}

const PAGE_SIZE = 3;

export default function CustomerReviews({ summary, reviews, writeReviewHref }: CustomerReviewsProps) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [sortBy, setSortBy] = useState<SortOption>("highest");
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>("all");
  const [votes, setVotes] = useState<Record<string, { up: number; down: number; voted: "up" | "down" | null }>>(
    () => Object.fromEntries(reviews.map((r) => [r.id, { up: r.thumbsUp, down: r.thumbsDown, voted: null }])),
  );
  const [lightbox, setLightbox] = useState<{ items: ReviewPhoto[]; index: number } | null>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const [canScroll, setCanScroll] = useState({ left: false, right: false });
  // Relative dates ("2 days ago") depend on the clock, so the cached server HTML carries the plain
  // date and the relative form is swapped in after mount.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);

  const totalRated = summary.breakdown.reduce((sum, row) => sum + row.count, 0);

  const visibleReviews = useMemo(() => {
    const filtered =
      ratingFilter === "all" ? reviews : reviews.filter((review) => Math.round(review.rating) === ratingFilter);
    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case "highest":
          return b.rating - a.rating;
        case "lowest":
          return a.rating - b.rating;
        case "recent":
          return new Date(b.date).getTime() - new Date(a.date).getTime();
        case "helpful":
          return (votes[b.id]?.up ?? b.thumbsUp) - (votes[a.id]?.up ?? a.thumbsUp);
        default:
          return 0;
      }
    });
  }, [reviews, ratingFilter, sortBy, votes]);

  const updateScrollState = () => {
    const el = carouselRef.current;
    if (!el) return;
    setCanScroll({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  };
  useEffect(() => {
    updateScrollState();
    window.addEventListener("resize", updateScrollState);
    return () => window.removeEventListener("resize", updateScrollState);
  }, [summary.photos.length]);

  const handleFilterChange = (value: RatingFilter) => {
    setRatingFilter(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleSortChange = (value: SortOption) => {
    setSortBy(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleVote = (id: string, type: "up" | "down") => {
    setVotes((prev) => {
      const current = prev[id];
      if (!current) return prev;
      if (current.voted === type) {
        return { ...prev, [id]: { ...current, [type]: current[type] - 1, voted: null } };
      }
      const reverted = current.voted ? { ...current, [current.voted]: current[current.voted] - 1 } : current;
      return { ...prev, [id]: { ...reverted, [type]: reverted[type] + 1, voted: type } };
    });
  };

  const scrollCarousel = (direction: 1 | -1) => {
    const el = carouselRef.current;
    if (!el) return;
    // One tile (plus gap) per click.
    const tile = el.firstElementChild as HTMLElement | null;
    el.scrollBy({ left: direction * ((tile?.offsetWidth ?? 240) + 12), behavior: "smooth" });
  };

  const hasReviews = summary.totalCount > 0;
  const arrowClass =
    "hidden h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full border-4 border-[#f07a2b] bg-paper text-ink shadow-[0_0_0_2px_rgba(240,122,43,0.35)] transition-opacity duration-200 disabled:cursor-default disabled:text-ink/30 lg:flex";

  const writeReviewButton = writeReviewHref && (
    <Link
      href={writeReviewHref}
      className="flex h-10 items-center justify-center gap-2 rounded-md border border-white/30 px-5 font-heading text-sm font-semibold text-paper/80 transition-colors duration-200 hover:border-paper hover:text-paper max-lg:w-full"
    >
      <PencilIcon />
      Write a Review
    </Link>
  );

  return (
    <section className="flex flex-col gap-10 lg:gap-12">
      <h2 className="m-0 font-heading text-[22px] font-semibold text-paper lg:text-[40px] lg:font-bold">Reviews Summary</h2>

      {/* Mobile: just the score and the recommend % side by side, split by a rule; the breakdown and
          "talked about" cells are desktop-only. */}
      <div className="grid grid-cols-[3fr_2fr] max-lg:-mt-2 max-lg:border-b max-lg:border-white/30 max-lg:pb-5 lg:grid-cols-[1fr_1fr_1.45fr_1.2fr] lg:divide-x lg:divide-white/60">
        <div className="flex flex-col items-center justify-center gap-6 px-2 py-6 text-center max-lg:justify-start max-lg:border-r max-lg:border-white/40 lg:px-6 lg:py-4">
          <div className="flex flex-col items-center gap-2 max-lg:flex-row max-lg:flex-wrap max-lg:justify-center max-lg:gap-x-3 lg:flex-row lg:flex-wrap lg:justify-center lg:gap-x-4 lg:gap-y-3">
            <span className="font-heading text-[28px] font-semibold text-paper/90 lg:text-[32px] lg:text-paper">
              {summary.average.toFixed(1)}
            </span>
            <Stars rating={summary.average} size={20} className="lg:h-7 lg:w-7" />
            <span className="basis-full font-heading text-sm text-paper/50 lg:font-sans lg:text-base lg:font-medium lg:text-paper/80">
              {hasReviews
                ? `Based on ${summary.totalCount} review${summary.totalCount === 1 ? "" : "s"}`
                : "No reviews yet"}
            </span>
          </div>
          {writeReviewButton && <div className="max-lg:hidden">{writeReviewButton}</div>}
        </div>

        <div className="flex flex-col items-center justify-center gap-2 px-2 py-8 text-center lg:px-6">
          <span
            className={`font-heading font-semibold text-paper/90 lg:font-bold lg:text-paper ${hasReviews ? "text-[28px] lg:text-[32px]" : "text-xl lg:text-2xl"}`}
          >
            {hasReviews ? `${summary.recommendPercent}%` : "Be the first"}
          </span>
          <span className="max-w-32 font-heading text-base text-paper/90 lg:max-w-48 lg:font-sans lg:font-medium lg:text-paper">
            {hasReviews ? "would recommend this product" : "to review this product"}
          </span>
        </div>

        <div className="hidden flex-col justify-center gap-3 px-10 py-4 lg:flex">
          {summary.breakdown.map((row) => (
            <div key={row.stars} className="flex items-center gap-4">
              <span className="flex w-9 shrink-0 items-center gap-1 font-sans text-lg text-paper">
                {row.stars}
                <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
                  <path d="M10 1.5l2.6 5.3 5.9.8-4.3 4.1 1 5.8L10 14.7l-5.2 2.8 1-5.8L1.5 7.6l5.9-.8z" fill="currentColor" />
                </svg>
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#e8e8e8]">
                <div
                  className="h-full rounded-full bg-[#8c8c8c]"
                  style={{ width: `${totalRated ? (row.count / totalRated) * 100 : 0}%` }}
                />
              </div>
              <span className="w-10 shrink-0 text-right font-sans text-lg text-paper">{row.count}</span>
            </div>
          ))}
        </div>

        <div className="hidden flex-col justify-center gap-3 px-10 py-4 lg:flex">
          {summary.talkedAbout.length > 0 && (
            <>
              <span className="font-heading text-base font-semibold text-paper">Customers Talked About</span>
              <div className="flex flex-wrap gap-2">
                {summary.talkedAbout.map((tag) => (
                  <span key={tag} className="bg-[#d6ae36] px-5 py-1.5 font-heading text-sm font-medium text-paper">
                    {tag}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {writeReviewButton && <div className="-mt-4 lg:hidden">{writeReviewButton}</div>}

      {summary.photos.length > 0 && (
        <div className="flex items-center gap-6 lg:-mx-2">
          <button
            type="button"
            onClick={() => scrollCarousel(-1)}
            disabled={!canScroll.left}
            aria-label="Scroll photos left"
            className={arrowClass}
          >
            <ChevronIcon direction="left" />
          </button>
          <div
            ref={carouselRef}
            onScroll={updateScrollState}
            className="flex flex-1 snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-smooth scrollbar-none max-lg:-mx-4 max-lg:px-4 lg:gap-3 [&::-webkit-scrollbar]:hidden"
          >
            {summary.photos.map((photo, index) => (
              <button
                key={`${photo.review.id}-${photo.url}-${index}`}
                type="button"
                onClick={() => setLightbox({ items: summary.photos, index })}
                aria-label={`Open customer ${photo.kind} ${index + 1} of ${summary.photos.length}`}
                className="relative aspect-square w-[62%] shrink-0 cursor-pointer snap-center overflow-hidden border-0 bg-[#c4c4c4] p-0 lg:w-[calc((100%-48px)/5)] lg:snap-start"
              >
                <MediaThumb item={photo} sizes="(min-width: 1024px) 20vw, 62vw" />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => scrollCarousel(1)}
            disabled={!canScroll.right}
            aria-label="Scroll photos right"
            className={arrowClass}
          >
            <ChevronIcon direction="right" />
          </button>
        </div>
      )}

      <div className="flex flex-col gap-4 max-lg:-mb-4">
        <h3 className="m-0 border-b-2 border-paper pb-2 font-heading text-[22px] font-semibold text-paper lg:pb-5 lg:font-sans lg:text-3xl lg:font-medium">
          {visibleReviews.length} reviews
        </h3>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/30 pt-2 pb-5 lg:pt-3 lg:pb-7">
          <select
            value={ratingFilter}
            onChange={(event) =>
              handleFilterChange(event.target.value === "all" ? "all" : (Number(event.target.value) as RatingFilter))
            }
            aria-label="Filter reviews by rating"
            className="h-10 cursor-pointer rounded-md border border-paper/80 bg-ink px-4 font-heading text-sm font-semibold text-paper lg:h-11 lg:min-w-28 lg:border-paper lg:bg-paper lg:font-sans lg:text-ink"
          >
            <option value="all">All Ratings</option>
            {[5, 4, 3, 2, 1].map((stars) => (
              <option key={stars} value={stars}>
                {stars} Star{stars > 1 ? "s" : ""}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-3 font-heading text-sm font-semibold text-paper lg:gap-4 lg:font-sans lg:text-lg">
            Sort
            <select
              value={sortBy}
              onChange={(event) => handleSortChange(event.target.value as SortOption)}
              aria-label="Sort reviews"
              className="h-10 cursor-pointer border-0 bg-transparent px-0 font-heading text-base font-normal text-paper lg:font-sans lg:text-lg"
            >
              {(Object.keys(SORT_LABELS) as SortOption[]).map((option) => (
                <option key={option} value={option} className="bg-ink">
                  {SORT_LABELS[option]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="flex flex-col divide-y divide-white/30">
        {visibleReviews.slice(0, visibleCount).map((review) => {
          const reviewVotes = votes[review.id];
          return (
            <article key={review.id} className="flex flex-col gap-2 py-5 first:pt-0 lg:gap-3 lg:py-7">
              <div className="flex items-start justify-between gap-4">
                <div className="mb-2 flex items-center gap-4 lg:mb-3 lg:gap-5">
                  <span className="flex h-15 w-15 shrink-0 items-center justify-center rounded-full bg-[#f0dfcc] font-heading text-lg font-bold text-ink lg:bg-[#d6ae36] lg:text-xl lg:font-semibold lg:text-paper">
                    {initials(review.author)}
                  </span>
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-heading text-xl font-medium text-paper lg:text-[28px] lg:leading-tight">
                        {review.author}
                      </span>
                      {review.verified && (
                        <span className="flex items-center gap-1.5 font-heading text-xs font-semibold text-paper lg:text-base">
                          Verified Buyer
                          <span className="flex rounded-full bg-paper p-0.5 text-ink">
                            <CheckIcon />
                          </span>
                        </span>
                      )}
                    </div>
                    {(review.ageRange || review.sport) && (
                      <span className="flex flex-wrap items-center gap-x-6 gap-y-1 font-sans text-sm text-paper/85 lg:gap-x-5 lg:text-lg lg:text-paper">
                        {review.ageRange && (
                          <span>
                            <span className="mr-2 font-heading font-semibold text-paper">Age Range</span>
                            {review.ageRange}
                          </span>
                        )}
                        {review.ageRange && review.sport && (
                          <span aria-hidden="true" className="hidden h-6 w-0.5 bg-paper lg:block" />
                        )}
                        {review.sport && (
                          <span>
                            <span className="mr-2 font-heading font-semibold text-paper">Sport</span>
                            {review.sport}
                          </span>
                        )}
                      </span>
                    )}
                  </div>
                </div>
                <time
                  dateTime={review.date}
                  className="shrink-0 font-sans text-base font-medium text-paper max-lg:hidden"
                >
                  {now === null ? absoluteDate(review.date) : relativeDate(review.date, now)}
                </time>
              </div>

              <Stars rating={review.rating} size={20} className="lg:h-6 lg:w-6" />
              {review.title && (
                <h4 className="m-0 mt-1 font-sans text-[15px] font-bold text-paper lg:font-heading lg:text-2xl lg:font-semibold">
                  {review.title}
                </h4>
              )}
              {review.text && (
                <p className="m-0 font-sans text-[15px] leading-[1.65] font-light text-paper/85 lg:text-[17px] lg:font-normal lg:text-paper">
                  {review.text}
                </p>
              )}

              {review.media.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {review.media.map((item, index) => (
                    <button
                      key={`${item.url}-${index}`}
                      type="button"
                      onClick={() =>
                        setLightbox({ items: review.media.map((m) => ({ ...m, review })), index })
                      }
                      aria-label={`Open ${item.kind} ${index + 1} from ${review.author}'s review`}
                      className="relative h-20 w-20 cursor-pointer overflow-hidden border-0 bg-[#c4c4c4] p-0 lg:h-24 lg:w-24"
                    >
                      <MediaThumb item={item} sizes="96px" />
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-4 flex items-center gap-4 font-heading text-base text-paper/50 lg:mt-6 lg:font-sans lg:text-[17px] lg:font-medium lg:text-paper">
                <span>Was this helpful?</span>
                {(["up", "down"] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleVote(review.id, type)}
                    aria-pressed={reviewVotes?.voted === type}
                    aria-label={type === "up" ? "Helpful" : "Not helpful"}
                    className={`flex cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 transition-colors duration-200 ${
                      reviewVotes?.voted === type ? "text-paper" : "text-paper/50 hover:text-paper lg:text-paper/80"
                    }`}
                  >
                    <ThumbIcon down={type === "down"} />
                    {type === "up" ? (reviewVotes?.up ?? review.thumbsUp) : (reviewVotes?.down ?? review.thumbsDown)}
                  </button>
                ))}
              </div>
            </article>
          );
        })}
      </div>

      {visibleCount < visibleReviews.length && (
        <button
          type="button"
          onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
          className="mx-auto -mt-4 flex h-10 w-41 cursor-pointer items-center justify-center rounded-md border border-white/30 bg-ink font-heading text-base font-semibold text-paper transition-colors duration-200 hover:border-paper lg:-mt-6 lg:h-16 lg:w-52 lg:rounded-lg lg:border-paper/80 lg:bg-[#111] lg:text-[22px] lg:font-medium"
        >
          Show More
        </button>
      )}

      {lightbox && (
        <ReviewMediaLightbox
          items={lightbox.items}
          index={lightbox.index}
          onIndexChange={(index) => setLightbox((lb) => (lb ? { ...lb, index } : lb))}
          onClose={() => setLightbox(null)}
        />
      )}
    </section>
  );
}
