import type { ReactNode } from "react";
import type { GiftPick } from "../../lib/rewards";

export interface CheckoutSummaryProps {
  itemCount: number;
  gifts?: GiftPick[];
  subtotal: number;
  coupon?: { code: string; discount: number } | null;
  shippingCost: number;
  shippingLabel?: string;
  ctaLabel: string;
  onContinue: () => void;
  ctaDisabled?: boolean;
  /** Small print under the button (e.g. the terms line on the final step). */
  note?: ReactNode;
}

function formatInr(amount: number) {
  // Percentage discounts can leave paise.
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 })}`;
}

export default function CheckoutSummary({
  itemCount,
  gifts = [],
  subtotal,
  coupon,
  shippingCost,
  shippingLabel,
  ctaLabel,
  onContinue,
  ctaDisabled = false,
  note,
}: CheckoutSummaryProps) {
  const total = subtotal - (coupon?.discount ?? 0) + shippingCost;

  return (
    <aside className="flex flex-col gap-6 rounded-2xl border border-white/10 bg-panel p-6">
      <h2 className="m-0 font-heading text-xl font-bold text-paper uppercase">Order Summary</h2>

      <div className="flex flex-col gap-3 font-sans text-sm">
        <div className="flex items-center justify-between text-paper">
          <span>
            Subtotal ({itemCount} {itemCount === 1 ? "item" : "items"})
          </span>
          <span>{formatInr(subtotal)}</span>
        </div>
        {coupon && (
          <div className="flex items-center justify-between gap-3 text-gold">
            <span className="min-w-0 break-words">Discount ({coupon.code})</span>
            <span className="shrink-0">−{formatInr(coupon.discount)}</span>
          </div>
        )}
        {gifts.map((gift) => (
          <div key={gift.variantSku} className="flex items-start justify-between gap-3 text-paper">
            <span className="flex flex-col">
              <span>Gift: {gift.name}</span>
              <span className="text-xs text-paper/40">
                {gift.label} · {gift.pointsCost.toLocaleString("en-IN")} pts
              </span>
            </span>
            <span className="text-gold">Free</span>
          </div>
        ))}
        <div className="flex items-center justify-between text-paper/50">
          <span>Shipping</span>
          <span>{shippingLabel ?? (shippingCost > 0 ? formatInr(shippingCost) : "Free")}</span>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-white/10 pt-5">
        <span className="font-heading text-base font-bold text-paper">Total</span>
        <span className="font-heading text-xl font-bold text-paper">{formatInr(total)}</span>
      </div>

      <button
        type="button"
        onClick={onContinue}
        disabled={ctaDisabled}
        className="flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-0 bg-red font-heading text-sm font-bold tracking-[0.04em] text-paper uppercase transition-opacity duration-200 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {ctaLabel} <span aria-hidden="true">→</span>
      </button>
      {note && <p className="-mt-3 mb-0 text-center font-sans text-xs leading-relaxed text-paper/45">{note}</p>}
    </aside>
  );
}
