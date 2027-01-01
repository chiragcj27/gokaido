"use client";

import { useEffect, useMemo, useState } from "react";
import AccordionItem from "../Accordion/AccordionItem";
import SizeGuideModal from "../SizeGuideModal/SizeGuideModal";
import type { ProductAccordionEntry, ProductColorOption, SizeGuide } from "../../lib/dummyProduct";
import { SIZE_VARIANTS, groupSizes, sizeLabel, splitSize, type SizeVariantSuffix } from "./sizeVariants";

export interface ProductInfoProps {
  name: string;
  description: string;
  price: number;
  mrp: number;
  /** Shown under the title on mobile; hidden when there are no reviews yet. */
  rating: { average: number; count: number };
  /** On mobile the colour picker lives here; on desktop it's overlaid on the gallery. */
  colors: ProductColorOption[];
  activeColorSlug: string;
  onColorChange: (colorSlug: string) => void;
  sizes: string[];
  activeSize: string;
  onSizeChange: (size: string) => void;
  accordion: ProductAccordionEntry[];
  sizeGuide: SizeGuide;
  /** Sizes this product/color actually offers — the size guide modal disables every other chart row. */
  availableSizes: string[];
  onAddToBag: (quantity: number) => void;
  /** Absolute link to the product in the chosen colour and size, for "Share on WhatsApp". */
  shareUrl: string;
}

const PINCODE_STORAGE_KEY = "gokaido:pincode";
/** Placeholder delivery promise — there's no serviceability/ETA API yet (see DUMMY_DATA.md). */
const DUMMY_DELIVERY_DAYS = 4;
/** Descriptions longer than this get clamped behind "Read More" on mobile. */
const DESCRIPTION_CLAMP_CHARS = 180;

function formatInr(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function ordinal(day: number) {
  if (day % 100 >= 11 && day % 100 <= 13) return `${day}th`;
  return `${day}${["th", "st", "nd", "rd"][day % 10] ?? "th"}`;
}

function deliveryDateLabel() {
  const date = new Date();
  date.setDate(date.getDate() + DUMMY_DELIVERY_DAYS);
  return `${ordinal(date.getDate())} ${date.toLocaleDateString("en-IN", { month: "long" })}`;
}

const sectionLabelClass =
  "font-heading text-xs font-bold tracking-[0.08em] text-paper/50 uppercase max-lg:text-[15px] max-lg:font-semibold max-lg:tracking-[0.12em] max-lg:text-paper/80";

export default function ProductInfo({
  name,
  description,
  price,
  mrp,
  rating,
  colors,
  activeColorSlug,
  onColorChange,
  sizes,
  activeSize,
  onSizeChange,
  accordion,
  sizeGuide,
  availableSizes,
  onAddToBag,
  shareUrl,
}: ProductInfoProps) {
  const [sizePickerOpen, setSizePickerOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [pincode, setPincode] = useState("");
  const [checkedPincode, setCheckedPincode] = useState<string | null>(null);
  const discountPct = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const activeColor = colors.find((color) => color.slug === activeColorSlug) ?? colors[0];
  const clampDescription = description.length > DESCRIPTION_CLAMP_CHARS;

  // Remember the shopper's pincode across product pages.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(PINCODE_STORAGE_KEY);
      if (saved) {
        setPincode(saved);
        setCheckedPincode(saved);
      }
    } catch {
      // localStorage unavailable — shopper just re-enters it
    }
  }, []);

  const groupedSizes = useMemo(() => groupSizes(sizes), [sizes]);
  const activeSplit = splitSize(activeSize ?? "");

  const handleSizeSelect = (size: string) => {
    onSizeChange(size);
    setSizePickerOpen(false);
  };

  // Two-step picker: a new base size keeps the current variant when that combination exists,
  // otherwise falls back to the first variant the base has. The panel stays open so the
  // shopper can go on to step 2; picking a variant closes it.
  const handleBaseSelect = (base: string) => {
    const variants = groupedSizes?.lookup.get(base);
    if (!variants) return;
    const size = variants.get(activeSplit.suffix) ?? variants.values().next().value;
    if (size) onSizeChange(size);
  };

  const handleVariantSelect = (suffix: SizeVariantSuffix) => {
    const size = groupedSizes?.lookup.get(activeSplit.base)?.get(suffix);
    if (!size) return;
    onSizeChange(size);
    setSizePickerOpen(false);
  };

  const handleSizeGuideSelect = (size: string) => {
    onSizeChange(size);
    setSizeGuideOpen(false);
  };

  const handlePincodeSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (checkedPincode !== null) {
      // "Change" — reopen the field for editing.
      setCheckedPincode(null);
      return;
    }
    if (!/^\d{6}$/.test(pincode)) return;
    setCheckedPincode(pincode);
    try {
      localStorage.setItem(PINCODE_STORAGE_KEY, pincode);
    } catch {
      // localStorage unavailable — fine, it just won't be remembered
    }
  };

  // Below `lg` the two column wrappers are `display: contents`, so every block below is a direct
  // flex item of the outer column and `order-*` lays them out in the mobile design's sequence.
  // From `lg` up the columns are real again and `lg:order-0` restores source order inside each.
  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[689px_448px] lg:justify-between lg:gap-10">
      <div className="contents lg:flex lg:flex-col lg:gap-8">
        <div className="order-1 flex flex-col gap-4 max-lg:gap-3 lg:order-0">
          <div className="flex flex-col gap-1">
            <h1 className="m-0 font-heading text-3xl font-normal text-paper max-lg:text-[22px] max-lg:font-semibold">
              {name}
            </h1>
            {rating.count > 0 && (
              <div className="flex items-baseline gap-4 font-heading lg:hidden">
                <span className="text-base font-bold text-paper">{rating.average.toFixed(1)}</span>
                <span className="text-sm text-paper/50">
                  {rating.count.toLocaleString("en-IN")} Rating{rating.count === 1 ? "" : "s"}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 max-lg:mt-2">
            <span className="font-heading text-xl font-bold text-paper max-lg:text-2xl">
              {formatInr(price)}
              <span className="max-lg:hidden">/PAIR</span>
            </span>
            {mrp > price && (
              <span className="font-sans text-sm text-paper/40 line-through max-lg:font-heading max-lg:text-base">
                <span className="max-lg:hidden">MRP: {mrp.toLocaleString("en-IN")}</span>
                <span className="lg:hidden">{formatInr(mrp)}</span>
              </span>
            )}
            {discountPct > 0 && (
              <span className="rounded-md bg-white/10 px-2 py-1 font-sans text-xs font-semibold text-paper/70 max-lg:bg-white/15 max-lg:px-2.5 max-lg:font-heading max-lg:text-sm max-lg:font-bold max-lg:text-paper">
                {discountPct}% OFF
              </span>
            )}
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`${name} on Gokaido\n${shareUrl}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on WhatsApp"
              className="ml-auto flex h-9 items-center gap-2 rounded-full border border-white/20 px-3.5 font-sans text-sm text-paper/80 transition-colors duration-200 hover:border-white/50 hover:text-paper"
            >
              <svg viewBox="0 0 32 32" width="18" height="18" fill="currentColor" aria-hidden="true" className="text-[#25d366]">
                <path d="M16.004 3C8.82 3 3 8.82 3 16c0 2.29.6 4.53 1.74 6.5L3 29l6.68-1.75A12.94 12.94 0 0 0 16.004 29C23.18 29 29 23.18 29 16S23.18 3 16.004 3Zm0 23.8c-2.02 0-4-.54-5.73-1.57l-.41-.24-3.96 1.04 1.06-3.86-.27-.4A10.73 10.73 0 0 1 5.2 16c0-5.96 4.85-10.8 10.8-10.8 5.96 0 10.8 4.84 10.8 10.8 0 5.96-4.84 10.8-10.8 10.8Zm5.92-8.09c-.32-.16-1.92-.95-2.22-1.06-.3-.11-.51-.16-.73.16-.21.32-.84 1.06-1.03 1.27-.19.22-.38.24-.7.08-.32-.16-1.37-.5-2.6-1.6-.96-.86-1.61-1.92-1.8-2.24-.19-.32-.02-.5.14-.66.15-.14.32-.38.48-.56.16-.19.21-.32.32-.54.11-.21.05-.4-.03-.56-.08-.16-.73-1.75-1-2.4-.26-.63-.53-.54-.73-.55h-.62c-.21 0-.56.08-.86.4-.3.32-1.13 1.1-1.13 2.69 0 1.58 1.16 3.12 1.32 3.33.16.21 2.28 3.48 5.52 4.88.77.33 1.37.53 1.84.68.77.25 1.48.21 2.03.13.62-.09 1.92-.78 2.19-1.54.27-.76.27-1.41.19-1.54-.08-.14-.29-.22-.62-.38Z" />
              </svg>
              Share
            </a>
          </div>
        </div>

        {/* Mobile-only colour picker — desktop has it overlaid on the gallery. */}
        {colors.length > 0 && (
          <div className="order-2 flex flex-col gap-2 border-y border-white/30 py-3 lg:hidden">
            <div className="flex items-center gap-3">
              {colors.map((color) => (
                <button
                  key={color.slug}
                  type="button"
                  aria-label={color.name}
                  aria-pressed={color.slug === activeColorSlug}
                  onClick={() => onColorChange(color.slug)}
                  className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-transparent p-0 ${
                    color.slug === activeColorSlug ? "border-2 border-paper" : "border-0"
                  }`}
                >
                  <span
                    className="block h-6.5 w-6.5 rounded-full border border-white/25"
                    style={{ backgroundColor: color.hex }}
                  />
                </button>
              ))}
            </div>
            <span className="font-heading text-sm font-semibold text-paper">{activeColor?.name}</span>
          </div>
        )}

        <div className="order-7 flex flex-col gap-3 max-lg:border-t max-lg:border-white/30 max-lg:pt-5 lg:order-0">
          <span className={sectionLabelClass}>Product Description</span>
          <p
            className={`m-0 max-w-[62ch] font-sans text-sm leading-relaxed text-paper/60 max-lg:text-[15px] ${
              clampDescription && !descriptionExpanded ? "max-lg:line-clamp-4" : ""
            }`}
          >
            {description}
          </p>
          {clampDescription && (
            <button
              type="button"
              onClick={() => setDescriptionExpanded((value) => !value)}
              aria-expanded={descriptionExpanded}
              className="flex cursor-pointer items-center gap-3 self-start border-0 bg-transparent p-0 font-sans text-[15px] text-paper/80 lg:hidden"
            >
              <span aria-hidden="true" className="text-lg leading-none">
                {descriptionExpanded ? "−" : "+"}
              </span>
              {descriptionExpanded ? "Read Less" : "Read More"}
            </button>
          )}
        </div>

        <div className="order-8 border-t border-white/10 max-lg:-mt-2 max-lg:border-white/30 lg:order-0">
          {accordion.map((entry) => (
            <AccordionItem key={entry.title} title={entry.title} uppercaseTitle>
              {entry.content}
            </AccordionItem>
          ))}
        </div>
      </div>

      <div className="contents lg:flex lg:flex-col lg:gap-4">
        {/* Mobile: pinned to the bottom of the viewport so Add to Bag is always in reach.
            z-40 keeps it under the modals (z-50). globals.css pads <body> (via data-mobile-atb-bar)
            so the footer's last row isn't hidden behind it. */}
        <div
          data-mobile-atb-bar
          className="order-4 flex gap-3 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-40 max-lg:border-t max-lg:border-white/15 max-lg:bg-ink max-lg:px-4 max-lg:pt-3 max-lg:pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:order-0">
          <div className="flex h-10 w-23 shrink-0 items-center justify-between rounded-md border border-paper px-1 font-sans text-paper lg:hidden">
            <button
              type="button"
              aria-label="Decrease quantity"
              disabled={quantity <= 1}
              onClick={() => setQuantity((value) => Math.max(1, value - 1))}
              className="h-full w-7 cursor-pointer border-0 bg-transparent p-0 text-lg text-paper disabled:opacity-40"
            >
              -
            </button>
            <span aria-live="polite" className="text-base">
              {quantity}
            </span>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => setQuantity((value) => value + 1)}
              className="h-full w-7 cursor-pointer border-0 bg-transparent p-0 text-lg text-paper"
            >
              +
            </button>
          </div>

          <button
            type="button"
            // The quantity stepper is mobile-only, so desktop always adds one.
            onClick={() => onAddToBag(window.matchMedia("(min-width: 1024px)").matches ? 1 : quantity)}
            className="flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-red bg-red font-heading text-sm font-bold tracking-[0.04em] text-paper uppercase transition-colors duration-200 hover:bg-transparent hover:text-red max-lg:h-10 max-lg:rounded-none max-lg:text-xs max-lg:font-semibold max-lg:tracking-[0.16em]"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path
                d="M6 8h12l-1 12.5a1.5 1.5 0 0 1-1.5 1.5h-7a1.5 1.5 0 0 1-1.5-1.5zM9 8V6a3 3 0 0 1 6 0v2"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
            Add to Bag
          </button>
        </div>

        <div className="order-5 lg:order-0">
          <div className="hidden items-start gap-3 lg:flex">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" className="mt-0.5 shrink-0 text-paper/50">
              <path
                d="M7 7h13M7 7l3-3M7 7l3 3M17 17H4M17 17l-3-3M17 17l-3 3"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <p className="m-0 font-sans text-xs leading-relaxed text-paper/50">
              Estimated time for complimentary Express delivery or Collect in Store: Tue, 1 Sept - Wed, 2 Sept
            </p>
          </div>

          <form onSubmit={handlePincodeSubmit} className="flex flex-col gap-3 pb-4 lg:hidden">
            <label htmlFor="pdp-pincode" className="sr-only">
              Delivery pincode
            </label>
            <div className="flex h-10 overflow-hidden rounded-md border border-white/40 bg-paper">
              <input
                id="pdp-pincode"
                type="text"
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={6}
                placeholder="Enter pincode"
                value={pincode}
                readOnly={checkedPincode !== null}
                onChange={(event) => setPincode(event.target.value.replace(/\D/g, ""))}
                className="min-w-0 flex-1 border-0 bg-transparent px-4 font-sans text-base text-ink outline-none placeholder:text-ink/40"
              />
              <button
                type="submit"
                className="w-35 shrink-0 cursor-pointer border-0 border-l border-ink bg-transparent font-heading text-base font-semibold text-ink"
              >
                {checkedPincode !== null ? "Change" : "Check"}
              </button>
            </div>
            {checkedPincode !== null && (
              <p className="m-0 flex items-center gap-2 font-sans text-sm text-paper">
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" className="shrink-0 text-paper/70">
                  <path
                    d="M2 6h11v10H2zM13 9h4l3 3.5V16h-7M5.5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM16.5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                </svg>
                Express Delivery By {deliveryDateLabel()}
              </p>
            )}
          </form>
        </div>

        <div className="order-3 flex flex-col gap-3 border-t border-white/10 pt-4 max-lg:border-0 max-lg:pt-0 lg:order-0">
          <div className="flex items-center justify-between">
            <span className={sectionLabelClass}>Select Size</span>
            <button
              type="button"
              onClick={() => setSizeGuideOpen(true)}
              className="cursor-pointer border-0 bg-transparent p-0 font-sans text-xs text-paper/60 underline hover:text-paper max-lg:text-sm"
            >
              Size Guide
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSizePickerOpen((open) => !open)}
            aria-expanded={sizePickerOpen}
            className="flex h-13 w-full cursor-pointer items-center justify-between rounded-lg border border-white/20 bg-transparent px-4 font-sans text-sm text-paper transition-colors duration-200 hover:border-white/40 max-lg:h-11.5 max-lg:rounded-md max-lg:border-white/30 max-lg:text-base"
          >
            <span className={groupedSizes ? "uppercase" : undefined}>
              {activeSize ? sizeLabel(activeSize, groupedSizes) : "Choose Size"}
            </span>
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              aria-hidden="true"
              className={`transition-transform duration-200 ${sizePickerOpen ? "rotate-180" : ""}`}
            >
              <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          <div
            className={`-mx-1 grid overflow-hidden transition-all duration-300 ease-out ${
              sizePickerOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
            }`}
          >
            {/* p-1 leaves room for the selected chip's ring (2px + 2px offset), which the
                overflow-hidden needed for the collapse animation would otherwise clip;
                -mx-1 above keeps the chips aligned with the field. */}
            {groupedSizes ? (
              <div className="min-h-0 overflow-hidden p-1">
                <div className="flex flex-col gap-4 rounded-lg border border-white/10 bg-black p-5 max-lg:p-4">
                  <span className="font-heading text-[11px] font-bold tracking-[0.06em] text-paper/60 uppercase">
                    1. Choose base size
                  </span>
                  <div role="group" aria-label="Base size" className="grid grid-cols-5 gap-3 max-lg:gap-2">
                    {groupedSizes.bases.map((base) => {
                      const selected = base === activeSplit.base;
                      return (
                        <button
                          key={base}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => handleBaseSelect(base)}
                          className={`h-11 cursor-pointer rounded-md border bg-[#1a1a1a] font-heading text-sm font-semibold text-paper transition-colors duration-200 hover:border-white/40 ${
                            selected ? "border-red" : "border-white/10"
                          }`}
                        >
                          {base}
                        </button>
                      );
                    })}
                  </div>

                  <span className="mt-1 font-heading text-[11px] font-bold tracking-[0.06em] text-paper/60 uppercase">
                    2. Choose variant
                  </span>
                  <div role="group" aria-label="Variant" className="grid grid-cols-3 gap-3 max-lg:gap-2">
                    {SIZE_VARIANTS.map(({ suffix, label }) => {
                      const available = groupedSizes.lookup.get(activeSplit.base)?.has(suffix) ?? false;
                      const selected = available && suffix === activeSplit.suffix;
                      return (
                        <button
                          key={label}
                          type="button"
                          aria-pressed={selected}
                          disabled={!available}
                          onClick={() => handleVariantSelect(suffix)}
                          className={`h-12 cursor-pointer rounded-md border font-heading text-sm font-semibold uppercase transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-30 max-lg:h-11 ${
                            selected
                              ? "border-red bg-red text-paper"
                              : "border-white/10 bg-[#1a1a1a] text-paper enabled:hover:border-white/40"
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex min-h-0 flex-wrap gap-2.5 overflow-hidden p-1">
                {sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    aria-pressed={size === activeSize}
                    onClick={() => handleSizeSelect(size)}
                    className={`h-11 min-w-11 cursor-pointer rounded-lg bg-paper px-3 font-heading text-sm font-semibold text-ink transition-shadow duration-200 ${
                      size === activeSize ? "ring-2 ring-red ring-offset-2 ring-offset-ink" : ""
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <SizeGuideModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        sizeGuide={sizeGuide}
        availableSizes={availableSizes}
        activeSize={activeSize}
        onSizeSelect={handleSizeGuideSelect}
      />
    </div>
  );
}
