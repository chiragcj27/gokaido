"use client";

// Colour + size picker behind every card's "Add to Cart": a card has no room to choose a size, so
// the button opens this dialog, which loads the product's live variants and adds the chosen SKU.

import Image from "next/image";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { apiRequest } from "../../lib/auth/authStore";
import { useCart } from "../../lib/cartStore";
import { colorLookup, compareSizes } from "../../lib/pdp/adapter";
import type { ApiColor, ApiProduct } from "../../lib/pdp/apiTypes";

interface QuickAddRequest {
  slug: string;
  title: string;
  /** Colour picked on the card, preselected here. */
  colorName?: string;
}

const PLACEHOLDER_IMAGE = "/dummy/product-placeholder.png";
const QuickAddContext = createContext<((request: QuickAddRequest) => void) | null>(null);

const formatInr = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

export function QuickAddProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<QuickAddRequest | null>(null);
  const close = useCallback(() => setRequest(null), []);
  return (
    <QuickAddContext.Provider value={setRequest}>
      {children}
      {request && <QuickAddDialog request={request} onClose={close} />}
    </QuickAddContext.Provider>
  );
}

/** Returns a function that opens the picker for a product. */
export function useQuickAdd() {
  const open = useContext(QuickAddContext);
  if (!open) throw new Error("useQuickAdd must be used within a QuickAddProvider");
  return open;
}

function QuickAddDialog({ request, onClose }: { request: QuickAddRequest; onClose: () => void }) {
  const { addItem } = useCart();
  const [product, setProduct] = useState<ApiProduct | null>(null);
  const [colors, setColors] = useState<ApiColor[]>([]);
  const [failed, setFailed] = useState(false);
  const [color, setColor] = useState(request.colorName ?? "");
  const [pickedSize, setPickedSize] = useState("");
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let cancelled = false;
    apiRequest<{ product: ApiProduct }>(`/products/${encodeURIComponent(request.slug)}`)
      .then(({ product: loaded }) => {
        if (cancelled) return;
        const active = loaded.variants.filter((v) => v.isActive);
        setProduct({ ...loaded, variants: active });
        // Keep the card's colour if it can be bought; otherwise the first one that can.
        setColor((current) =>
          active.some((v) => v.color === current && v.stock > 0)
            ? current
            : ((active.find((v) => v.stock > 0) ?? active[0])?.color ?? ""),
        );
      })
      .catch(() => !cancelled && setFailed(true));
    // Swatch colours only: a neutral grey is shown without them.
    apiRequest<{ colors: ApiColor[] }>("/colors")
      .then((res) => !cancelled && setColors(res.colors))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [request.slug]);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      opener?.focus({ preventScroll: true });
    };
  }, [onClose]);

  const resolveColor = useMemo(() => colorLookup(colors), [colors]);
  const variants = product?.variants ?? [];
  const colorNames = [...new Set(variants.map((v) => v.color))];
  const sizes = variants.filter((v) => v.color === color).sort((a, b) => compareSizes(a.size, b.size));
  const buyable = sizes.filter((v) => v.stock > 0);
  // A single size needs no choosing.
  const selected = buyable.length === 1 ? buyable[0] : buyable.find((v) => v.size === pickedSize);
  const shown = selected ?? sizes[0];
  const image = sizes.find((v) => v.images?.length)?.images[0] ?? product?.cardImage ?? product?.images[0] ?? PLACEHOLDER_IMAGE;

  const add = () => {
    if (!product || !selected) return;
    addItem({
      id: selected.sku,
      productId: product._id,
      productSlug: product.slug,
      name: product.name,
      category: product.subcategory ?? product.category,
      imageSrc: image,
      size: selected.size,
      color: selected.color,
      price: selected.effectivePrice,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/80 backdrop-blur-sm animate-pane-fade sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-add-title"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-md flex-col gap-6 overflow-y-auto border border-white/15 bg-ink px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-paper sm:p-6"
      >
        <div className="flex items-start gap-4">
          <div className="relative h-20 w-24 shrink-0 overflow-hidden bg-panel">
            {product && <Image src={image} alt="" fill sizes="96px" className="object-cover object-center" />}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <h2 id="quick-add-title" className="m-0 font-heading text-base font-bold">
              {request.title}
            </h2>
            {shown && (
              <p className="m-0 flex items-baseline gap-2 font-heading text-sm font-bold">
                {formatInr(shown.effectivePrice)}
                {shown.mrp !== undefined && shown.mrp > shown.effectivePrice && (
                  <span className="font-sans text-xs font-normal text-paper/40 line-through">{formatInr(shown.mrp)}</span>
                )}
              </p>
            )}
          </div>
          <button
            ref={closeRef}
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="-mt-2 -mr-2 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center border-0 bg-transparent text-2xl leading-none text-paper/60 hover:text-paper"
          >
            ×
          </button>
        </div>

        {failed ? (
          <p role="alert" className="m-0 font-sans text-sm text-paper/70">
            We couldn&apos;t load the sizes.{" "}
            <Link href={`/products/${request.slug}`} onClick={onClose} className="text-paper underline">
              Open the product page
            </Link>
          </p>
        ) : !product ? (
          <p role="status" className="m-0 font-sans text-sm text-paper/50">
            Loading sizes…
          </p>
        ) : (
          <>
            <div className="flex flex-col gap-3">
              <span className="font-heading text-xs font-semibold text-paper/60">Colour: {color}</span>
              <div className="flex flex-wrap gap-3">
                {colorNames.map((name) => (
                  <button
                    key={name}
                    type="button"
                    aria-label={name}
                    aria-pressed={name === color}
                    onClick={() => setColor(name)}
                    style={{ backgroundColor: resolveColor(name).hex }}
                    className="h-8 w-8 cursor-pointer rounded-full border border-white/25 p-0 ring-offset-2 ring-offset-ink aria-pressed:ring-2 aria-pressed:ring-paper"
                  />
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <span className="font-heading text-xs font-semibold text-paper/60">Size</span>
              <div className="flex flex-wrap gap-2">
                {sizes.map((v) => (
                  <button
                    key={v.sku}
                    type="button"
                    disabled={v.stock <= 0}
                    aria-label={v.stock > 0 ? v.size : `${v.size}, out of stock`}
                    aria-pressed={v.sku === selected?.sku}
                    onClick={() => setPickedSize(v.size)}
                    className="h-11 min-w-12 cursor-pointer border border-white/30 bg-transparent px-3 font-heading text-sm font-semibold text-paper transition-colors hover:border-paper aria-pressed:border-paper aria-pressed:bg-paper aria-pressed:text-ink disabled:cursor-not-allowed disabled:border-white/10 disabled:text-paper/30 disabled:line-through"
                  >
                    {v.size}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={!selected}
              onClick={add}
              className="h-12 w-full shrink-0 cursor-pointer border border-red bg-red font-heading text-sm font-bold text-paper transition-colors hover:bg-transparent hover:text-red disabled:cursor-not-allowed disabled:border-white/20 disabled:bg-transparent disabled:text-paper/50"
            >
              {selected ? "Add to Cart" : buyable.length > 0 ? "Select a size" : "Out of stock"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
