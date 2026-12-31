"use client";

import { useState, type FormEvent } from "react";
import type { CouponState } from "../../lib/coupon";

export interface OrderSummaryProps {
  itemCount: number;
  subtotal: number;
  coupon: CouponState;
  onCheckout?: () => void;
}

function formatInr(amount: number) {
  // Percentage discounts can leave paise.
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 })}`;
}

export default function OrderSummary({ itemCount, subtotal, coupon, onCheckout }: OrderSummaryProps) {
  const [code, setCode] = useState("");

  const { applied } = coupon;

  const handleApply = (event: FormEvent) => {
    event.preventDefault();
    if (!code.trim() || coupon.checking) return;
    coupon.apply(code);
    setCode("");
  };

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
        {applied && (
          <div className="flex items-center justify-between gap-3 text-gold">
            <span className="min-w-0 break-words">Discount ({applied.code})</span>
            <span className="shrink-0">−{formatInr(applied.discount)}</span>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        {applied ? (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-white/20 px-3 py-2.5 font-sans text-sm text-paper">
            <span className="min-w-0 break-words">
              <strong>{applied.code}</strong> applied
            </span>
            <button
              type="button"
              onClick={coupon.remove}
              aria-label={`Remove discount code ${applied.code}`}
              className="shrink-0 cursor-pointer border-0 bg-transparent p-0 font-sans text-xs text-paper/60 underline hover:text-paper"
            >
              Remove
            </button>
          </div>
        ) : (
          <form onSubmit={handleApply} className="flex flex-col gap-2">
            <label htmlFor="discount-code" className="font-sans text-xs tracking-[0.04em] text-paper/50 uppercase">
              Discount Code
            </label>
            <div className="flex gap-2">
              <input
                id="discount-code"
                type="text"
                autoComplete="off"
                autoCapitalize="characters"
                maxLength={50}
                placeholder="Enter code"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                className="h-11 min-w-0 flex-1 rounded-lg border border-white/20 bg-transparent px-3 font-sans text-sm text-paper placeholder:text-paper/40 focus:border-white/50 focus:outline-none"
              />
              <button
                type="submit"
                disabled={coupon.checking}
                className="h-11 shrink-0 cursor-pointer rounded-lg border border-white/30 bg-transparent px-5 font-heading text-xs font-bold tracking-[0.04em] text-paper uppercase transition-colors duration-200 hover:bg-paper hover:text-ink disabled:cursor-wait disabled:opacity-50"
              >
                {coupon.checking ? "Checking…" : "Apply"}
              </button>
            </div>
          </form>
        )}
        {coupon.error && (
          <p role="alert" className="m-0 font-sans text-xs leading-relaxed text-red">
            {coupon.error}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-white/10 pt-5">
        <span className="font-heading text-base font-bold text-paper">Total</span>
        <span className="font-heading text-xl font-bold text-paper">{formatInr(subtotal - (applied?.discount ?? 0))}</span>
      </div>

      <button
        type="button"
        onClick={onCheckout}
        className="flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-0 bg-red font-heading text-sm font-bold tracking-[0.04em] text-paper uppercase transition-opacity duration-200 hover:opacity-90"
      >
        Proceed to Checkout <span aria-hidden="true">→</span>
      </button>

      <div className="flex justify-center font-sans text-[11px] text-paper/40">
        <span>Secure checkout</span>
      </div>
    </aside>
  );
}
