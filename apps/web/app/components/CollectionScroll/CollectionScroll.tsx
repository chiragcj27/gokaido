"use client";

import { useEffect, useRef, useState } from "react";
import PoppedCard, { type PoppedCardColor } from "../PoppedCard/PoppedCard";
import { useQuickAdd } from "../QuickAdd/QuickAdd";
import CollectionCategoryBar from "../CollectionCategoryBar/CollectionCategoryBar";
import Footer from "../Footer/Footer";
import CollectionMobile from "../CollectionMobile/CollectionMobile";

export interface CollectionProduct {
  /** Product slug (placeholder id on the sample page). */
  key: string;
  /** Mongo `_id`. Missing on placeholder products: no add-to-cart or wishlist on those. */
  id?: string;
  imageSrc: string;
  title: string;
  subtitle?: string;
  price?: string;
  originalPrice?: string;
  colors?: PoppedCardColor[];
  href?: string;
}

export interface CollectionSubcategory {
  key: string;
  imageSrc: string;
  /** Small preview shown on hover in the category bar; falls back to `imageSrc`. */
  iconSrc?: string;
  eyebrow?: string;
  title: string;
  description?: string;
  href?: string;
  products: CollectionProduct[];
}

interface CollectionSlideProps {
  subcategory: CollectionSubcategory;
  isActive: boolean;
}

function CollectionSlide({ subcategory, isActive }: CollectionSlideProps) {
  const quickAdd = useQuickAdd();
  return (
    <section
      data-collection-slide
      // Left column is the 594:896 share of the row, but the card's height follows its width (594:470 card
      // image), so on short viewports (e.g. Windows at 125-150% scaling) the column itself is capped so the
      // whole card fits inside the pane — capping the column (not just the card) hands the spare width to the grid.
      className="flex min-h-full w-full flex-col gap-10 px-6 pt-16 md:grid md:grid-cols-[min(calc((100%-3rem)*0.3987),max(18rem,calc((var(--pane-h)-14rem)*1.26)))_minmax(0,1fr)] md:items-start md:gap-12 md:pt-0 lg:px-10"
    >
      {/* Pinned to the top of the scroll pane while this section's grid scrolls past;
          releases with the section once its last product is reached. */}
      <div className="md:sticky md:top-0 md:flex md:h-[var(--pane-h)] md:items-center">
        <div
          className={`w-full shrink-0 transition-all duration-700 ease-out ${
            isActive ? "translate-y-0 opacity-100" : "translate-y-14 opacity-0"
          }`}
        >
          <PoppedCard
          variant="subcategory"
          imageSrc={subcategory.imageSrc}
          imageAlt={subcategory.title}
          eyebrow={subcategory.eyebrow}
          title={subcategory.title}
          description={subcategory.description}
          href={subcategory.href}
          />
        </div>
      </div>

      <div
        className={`grid grid-cols-2 gap-x-5 gap-y-10 pb-16 transition-all delay-100 duration-700 ease-out sm:grid-cols-3 md:py-16 ${
          isActive ? "translate-y-0 opacity-100" : "translate-y-14 opacity-0"
        }`}
      >
        {subcategory.products.map((product) => (
          <PoppedCard
            key={product.key}
            variant="product"
            imageSrc={product.imageSrc}
            imageAlt={product.title}
            title={product.title}
            subtitle={product.subtitle}
            price={product.price}
            originalPrice={product.originalPrice}
            colors={product.colors}
            href={product.href}
            wishlistId={product.id}
            onAddToCart={
              product.id
                ? (color) => quickAdd({ slug: product.key, title: product.title, colorName: color?.name })
                : undefined
            }
          />
        ))}
      </div>
    </section>
  );
}

export default function CollectionScroll({
  categoryName,
  subcategories,
}: {
  categoryName: string;
  subcategories: CollectionSubcategory[];
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const slides = () => Array.from(container.querySelectorAll<HTMLElement>("[data-collection-slide]"));

    const update = () => {
      // Fit the page to what's left of the viewport below the navbar so the document itself never scrolls.
      const wrapper = wrapperRef.current;
      if (wrapper) wrapper.style.setProperty("--top", `${wrapper.getBoundingClientRect().top + window.scrollY}px`);
      container.style.setProperty("--pane-h", `${container.clientHeight}px`);
      const els = slides();
      if (!els.length) return;
      // Sections have varying heights, so progress is each section's own scroll extent:
      // from its top edge to the next section's top (the last one runs to the end of the pane's scroll).
      const tops = els.map((el) => el.offsetTop);
      const y = container.scrollTop;
      let i = tops.length - 1;
      while (i > 0 && tops[i] > y) i--;
      const end = i === tops.length - 1 ? container.scrollHeight - container.clientHeight : tops[i + 1];
      const span = end - tops[i];
      const fraction = span > 0 ? Math.min(Math.max((y - tops[i]) / span, 0), 1) : 0;
      // Each section owns one dot; the last one's scroll carries the line on to the bar's far end (+0.5).
      const last = i === els.length - 1;
      setProgress(i + fraction * (last ? 0.5 : 1));
    };

    let raf = 0;
    const handleScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };

    update();
    container.addEventListener("scroll", handleScroll, { passive: true });
    const observer = new ResizeObserver(handleScroll);
    observer.observe(container);
    slides().forEach((el) => observer.observe(el));
    return () => {
      container.removeEventListener("scroll", handleScroll);
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [subcategories.length]);

  const activeIndex = Math.min(Math.floor(progress), subcategories.length - 1);

  const scrollToIndex = (index: number) => {
    const container = containerRef.current;
    const target = container?.querySelectorAll<HTMLElement>("[data-collection-slide]")[index];
    if (!container || !target) return;
    container.scrollTo({ top: target.offsetTop, behavior: "smooth" });
  };

  return (
    <>
      <CollectionMobile categoryName={categoryName} subcategories={subcategories} />

      {/* Desktop: pinned category bar over a self-scrolling pane. */}
      <div ref={wrapperRef} className="hidden h-[calc(100dvh-var(--top,0px))] flex-col md:flex">
        <CollectionCategoryBar
          categoryName={categoryName}
          steps={subcategories.map((subcategory) => ({
            key: subcategory.key,
            title: subcategory.title,
            imageSrc: subcategory.iconSrc ?? subcategory.imageSrc,
          }))}
          progress={progress}
          activeIndex={activeIndex}
          onStepClick={scrollToIndex}
        />

        <div
          ref={containerRef}
          className="relative flex-1 overflow-y-auto overflow-x-hidden scroll-smooth"
        >
          {subcategories.map((subcategory, index) => (
            <CollectionSlide key={subcategory.key} subcategory={subcategory} isActive={index === activeIndex} />
          ))}
          <Footer />
        </div>
      </div>
    </>
  );
}
