"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import ImageZoom from "./ImageZoom";
import type { ProductColorOption } from "../../lib/dummyProduct";

const HERO_INTRO_STORAGE_PREFIX = "gokaido:hero-intro:";

export interface ProductGalleryProps {
  productName: string;
  colors: ProductColorOption[];
  activeColorSlug: string;
  onColorChange: (colorSlug: string) => void;
  /** Rendered over the top-left of the photo (the breadcrumb). */
  overlay?: ReactNode;
}

export default function ProductGallery({
  productName,
  colors,
  activeColorSlug,
  onColorChange,
  overlay,
}: ProductGalleryProps) {
  const activeColor = colors.find((color) => color.slug === activeColorSlug) ?? colors[0];
  const [activeIndex, setActiveIndex] = useState(0);
  const isFirstImage = activeIndex === 0;
  const leftImage = activeColor.images[isFirstImage ? 0 : activeIndex - 1] ?? activeColor.images[0];
  const rightImage = isFirstImage ? null : (activeColor.images[activeIndex] ?? null);

  /** Photo open in the full-screen view; null = closed. */
  const [zoomIndex, setZoomIndex] = useState<number | null>(null);

  const [playHeroIntro, setPlayHeroIntro] = useState(false);
  useEffect(() => {
    const storageKey = `${HERO_INTRO_STORAGE_PREFIX}${productName}`;
    try {
      if (sessionStorage.getItem(storageKey)) return;
      sessionStorage.setItem(storageKey, "1");
      setPlayHeroIntro(true);
    } catch {
      // sessionStorage unavailable (e.g. private browsing) — skip the intro animation
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleColorSelect = (slug: string) => {
    setActiveIndex(0);
    onColorChange(slug);
  };

  const showPrevThumb = () =>
    setActiveIndex((index) => (index - 1 + activeColor.images.length) % activeColor.images.length);
  const showNextThumb = () => setActiveIndex((index) => (index + 1) % activeColor.images.length);

  return (
    <>
      <MobileCarousel key={activeColor.slug} productName={productName} color={activeColor} overlay={overlay} onZoom={setZoomIndex} />
      <div className="relative hidden aspect-1602/693 w-full overflow-hidden bg-panel lg:block">
        {/* Gallery photos are ordinary full-bleed shots (not transparent cut-outs), so each pane
            fills with object-cover: the first image spans the whole frame, and once split into
            halves each pane shows the centre of its photo with the sides cropped off. */}
        <div className={`absolute inset-0 flex ${playHeroIntro ? "animate-hero-expand" : ""}`}>
          <div
            className="relative h-full overflow-hidden"
            style={{
              flexBasis: isFirstImage ? "100%" : "50%",
              transition: "flex-basis 600ms cubic-bezier(0.65, 0, 0.35, 1)",
            }}
          >
            <div key={leftImage} className="animate-pane-fade relative h-full w-full">
              <Image
                src={leftImage}
                alt={`${productName} — ${activeColor.name}`}
                fill
                priority={isFirstImage}
                sizes="100vw"
                className="object-cover object-center"
                unoptimized={leftImage.endsWith(".svg")}
              />
              <ZoomTrigger index={isFirstImage ? 0 : activeIndex - 1} onZoom={setZoomIndex} />
            </div>
          </div>
          <div
            className="relative h-full overflow-hidden"
            style={{
              flexBasis: isFirstImage ? "0%" : "50%",
              transition: "flex-basis 600ms cubic-bezier(0.65, 0, 0.35, 1)",
            }}
          >
            {rightImage && (
              <div key={rightImage} className="animate-pane-slide-in relative h-full w-full">
                <Image
                  src={rightImage}
                  alt={`${productName} — ${activeColor.name}`}
                  fill
                  sizes="50vw"
                  className="object-cover object-center"
                  unoptimized={rightImage.endsWith(".svg")}
                />
                <ZoomTrigger index={activeIndex} onZoom={setZoomIndex} />
              </div>
            )}
          </div>
        </div>
        <div
          className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-paper/25"
          style={{
            opacity: isFirstImage ? 0 : 1,
            transition: "opacity 600ms cubic-bezier(0.65, 0, 0.35, 1)",
          }}
        />

        {overlay && <PhotoOverlay>{overlay}</PhotoOverlay>}

        <div className="absolute right-6 bottom-6 flex flex-col items-end gap-3">
          <div className="flex items-center gap-2.5 rounded-lg bg-ink/70 px-3 py-1.5 backdrop-blur-sm">
            <span className="rounded bg-white/10 px-2 py-1 font-sans text-xs text-paper/70">Colors :</span>
            <span className="font-sans text-sm text-paper">{activeColor.name}</span>
            <div className="flex gap-1.5">
              {colors.map((color) => (
                <button
                  key={color.slug}
                  type="button"
                  aria-label={color.name}
                  aria-pressed={color.slug === activeColorSlug}
                  onClick={() => handleColorSelect(color.slug)}
                  style={{ backgroundColor: color.hex }}
                  className={
                    color.slug === activeColorSlug
                      ? "h-6 w-6 cursor-pointer rounded-full border border-white/40 p-0 ring-2 ring-white/85 ring-offset-1 ring-offset-ink"
                      : "h-6 w-6 cursor-pointer rounded-full border border-white/40 p-0"
                  }
                />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {activeColor.images.map((image, index) => (
              <button
                key={`${image}-${index}`}
                type="button"
                aria-label={`View image ${index + 1}`}
                aria-pressed={index === activeIndex}
                onClick={() => setActiveIndex(index)}
                className={`relative h-16 w-16 shrink-0 overflow-hidden border bg-panel transition-colors duration-200 ${
                  index === activeIndex ? "border-paper/80" : "border-white/20 hover:border-white/40"
                }`}
              >
                <Image
                  src={image}
                  alt=""
                  fill
                  sizes="64px"
                  className="object-cover object-center"
                  unoptimized={image.endsWith(".svg")}
                />
              </button>
            ))}
            <button
              type="button"
              aria-label="Previous image"
              onClick={showPrevThumb}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-ink/70 text-paper backdrop-blur-sm transition-colors duration-200 hover:bg-ink"
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Next image"
              onClick={showNextThumb}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-ink/70 text-paper backdrop-blur-sm transition-colors duration-200 hover:bg-ink"
            >
              ›
            </button>
          </div>
        </div>
      </div>
      {zoomIndex !== null && (
        <ImageZoom
          images={activeColor.images}
          alt={`${productName} — ${activeColor.name}`}
          index={zoomIndex}
          onIndexChange={setZoomIndex}
          onClose={() => setZoomIndex(null)}
        />
      )}
    </>
  );
}

// Covers a photo: clicking anywhere on it opens the full-screen view.
function ZoomTrigger({ index, onZoom }: { index: number; onZoom: (index: number) => void }) {
  return (
    <button
      type="button"
      onClick={() => onZoom(index)}
      aria-label={`Zoom image ${index + 1}`}
      className="absolute inset-0 cursor-zoom-in border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-paper"
    />
  );
}

// Below `lg` the design swaps the split-pane gallery for a full-bleed swipe carousel with dots;
// the colour picker moves into ProductInfo. Keyed by colour so switching colour resets to slide 1.
function MobileCarousel({
  productName,
  color,
  overlay,
  onZoom,
}: {
  productName: string;
  color: ProductColorOption;
  overlay?: ReactNode;
  onZoom: (index: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [slide, setSlide] = useState(0);

  const handleScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    setSlide(Math.round(track.scrollLeft / track.clientWidth));
  };

  const goTo = (index: number) => {
    const track = trackRef.current;
    track?.scrollTo({ left: index * track.clientWidth, behavior: "smooth" });
  };

  return (
    <div className="relative bg-panel lg:hidden">
      <div
        ref={trackRef}
        onScroll={handleScroll}
        className="flex aspect-square snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
      >
        {color.images.map((image, index) => (
          <div key={`${image}-${index}`} className="relative h-full w-full shrink-0 snap-center">
            <Image
              src={image}
              alt={`${productName} — ${color.name}`}
              fill
              priority={index === 0}
              sizes="100vw"
              className="object-cover object-center"
              unoptimized={image.endsWith(".svg")}
            />
            <ZoomTrigger index={index} onZoom={onZoom} />
          </div>
        ))}
      </div>
      {overlay && <PhotoOverlay>{overlay}</PhotoOverlay>}
      {color.images.length > 1 && (
        <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2">
          {color.images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              aria-label={`View image ${index + 1}`}
              aria-current={index === slide}
              onClick={() => goTo(index)}
              className={`h-2.5 w-2.5 cursor-pointer rounded-full border border-paper p-0 transition-colors duration-200 ${
                index === slide ? "bg-ink/80" : "bg-paper"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// Top strip over the photo: a soft dark gradient keeps light text readable on bright shots, and the
// inset matches the page gutter so the breadcrumb lines up with the content below.
function PhotoOverlay({ children }: { children: ReactNode }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 bg-linear-to-b from-ink/60 to-transparent px-4 pt-4 pb-10 [text-shadow:0_1px_2px_rgb(0_0_0/0.5)] md:px-8 lg:px-12 lg:pt-6">
      <div className="pointer-events-auto w-fit max-w-full">{children}</div>
    </div>
  );
}
