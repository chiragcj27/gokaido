"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useQuickAdd } from "../QuickAdd/QuickAdd";
import PoppedCard, { type PoppedCardColor } from "../PoppedCard/PoppedCard";

export interface BestsellerProduct {
  /** Missing on placeholder products: no add-to-cart or wishlist on those. */
  id?: string;
  slug: string;
  title: string;
  subtitle?: string;
  badge?: string;
  /** The product's `cardImage` (its card/thumbnail photo), not its gallery images. */
  imageSrc: string;
  price: number;
  mrp?: number;
  colors?: PoppedCardColor[];
}

export interface BestsellersProps {
  title?: string;
  /** Optional line under the heading (e.g. a search result count or empty-state message). */
  subtitle?: ReactNode;
  /** Rendered under the cards inside the section (e.g. pagination on search results). */
  footer?: ReactNode;
  products: BestsellerProduct[];
  /**
   * "carousel" (default) is the homepage's single row; "grid" wraps every
   * product into rows of four for longer lists (About Us).
   */
  layout?: "carousel" | "grid";
  /**
   * Phones only: replaces the centred heading with a left-aligned `mobileTitle`
   * and a "Shop All" link to this href on the right.
   */
  shopAllHref?: string;
  mobileTitle?: string;
  /** Smaller heading for pages where the title is long (e.g. search results). */
  compactTitle?: boolean;
  /** Grid only: show this many placeholder cards instead of `products` (results still loading). */
  loadingCount?: number;
}

function formatInr(amount: number) {
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * "Bestsellers" section: centred heading over product cards.
 * Carousel: four-up from lg, a 2-column grid from md, and on phones a
 * horizontally scrolling row with the next card peeking in.
 * Grid: 2 columns (2×2 on mobile) → 4 from lg, wrapping into as many rows as there are products.
 */
export default function Bestsellers({
  title = "Bestsellers",
  subtitle,
  footer,
  products,
  layout = "carousel",
  shopAllHref,
  mobileTitle = title,
  compactTitle = false,
  loadingCount = 0,
}: BestsellersProps) {
  const quickAdd = useQuickAdd();
  const mobileHeader = Boolean(shopAllHref);
  return (
    <section className="w-full bg-ink px-4 py-16 text-paper sm:px-6 lg:px-8 lg:py-20">
      {mobileHeader && (
        <div className="flex items-center justify-between gap-4 md:hidden">
          <h2 className="m-0 font-heading text-[20px] font-medium leading-none">{mobileTitle}</h2>
          <Link href={shopAllHref!} className="shrink-0 font-sans text-[15px] font-medium text-paper underline underline-offset-4">
            Shop All
          </Link>
        </div>
      )}
      <h2
        className={`m-0 text-center font-heading font-semibold leading-none ${
          compactTitle ? "text-[clamp(24px,2.6vw,40px)]" : "text-[clamp(28px,3.6vw,54px)]"
        } ${
          mobileHeader ? "max-md:hidden" : ""
        }`}
      >
        {title}
      </h2>
      {subtitle && <div className="m-0 mt-4 text-center font-sans text-base text-paper/60">{subtitle}</div>}

      <div
        className={
          layout === "grid"
            ? "mx-auto mt-6 grid max-w-7xl grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:mt-10 lg:grid-cols-4 lg:gap-y-14"
            : // Phones: a swipeable row bleeding to the screen edges (-mx-4/px-4
              // undo the section padding) with snap so a card lands aligned.
              "-mx-4 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 md:mx-0 md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:px-0 lg:mt-10 lg:grid-cols-4 lg:gap-6"
        }
      >
        {loadingCount > 0
          ? Array.from({ length: loadingCount }, (_, i) => <CardSkeleton key={i} />)
          : products.map((product) => (
          <div key={product.slug} className={layout === "grid" ? undefined : "w-[70vw] shrink-0 snap-start md:w-auto"}>
            <PoppedCard
              variant="product"
              imageSrc={product.imageSrc}
              imageAlt={product.title}
              title={product.title}
              subtitle={product.subtitle}
              badge={product.badge}
              price={formatInr(product.price)}
              originalPrice={product.mrp ? formatInr(product.mrp) : undefined}
              colors={product.colors}
              href={`/products/${product.slug}`}
              wishlistId={product.id}
              onAddToCart={
                product.id
                  ? (color) => quickAdd({ slug: product.slug, title: product.title, colorName: color?.name })
                  : undefined
              }
            />
          </div>
        ))}
      </div>
      {footer && <div className="mt-12 lg:mt-16">{footer}</div>}
    </section>
  );
}

/** Same proportions as PoppedCard's product variant (image, title/price row, swatches). */
function CardSkeleton() {
  return (
    <div aria-hidden="true" className="flex animate-pulse flex-col motion-reduce:animate-none">
      <div className="aspect-594/470 bg-panel" />
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="flex flex-1 flex-col gap-2">
          <div className="h-3.5 w-3/4 rounded-sm bg-white/10" />
          <div className="h-3 w-1/2 rounded-sm bg-white/6" />
        </div>
        <div className="h-3.5 w-14 rounded-sm bg-white/10" />
      </div>
      <div className="mt-3.5 flex gap-2">
        <div className="h-4 w-4 rounded-full bg-white/8" />
        <div className="h-4 w-4 rounded-full bg-white/8" />
      </div>
    </div>
  );
}
