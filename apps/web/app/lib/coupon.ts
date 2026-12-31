"use client";

// The discount code on the bag. Only the code is kept (localStorage, so it
// survives the login detour and a failed payment); what it's worth is asked of
// the API each time the bag or the signed-in customer changes. The order
// applies the code for real, server-side (lib/checkout/placeOrder.ts).

import { useCallback, useEffect, useState } from "react";
import { ApiRequestError, apiRequest, useAuth } from "./auth/authStore";
import { COUPON_STORAGE_KEY, type CartItem } from "./cartStore";

const DEBOUNCE_MS = 300;

function store(code: string | null) {
  try {
    if (code) localStorage.setItem(COUPON_STORAGE_KEY, code);
    else localStorage.removeItem(COUPON_STORAGE_KEY);
  } catch {
    // Storage blocked — the code just won't survive leaving the page.
  }
}

export interface CouponState {
  /** The accepted code, with its discount in rupees; null until the API has accepted one. */
  applied: { code: string; discount: number } | null;
  /** The discount is being worked out; the total on screen may be about to change. */
  checking: boolean;
  /** Why the last code was refused or taken off. */
  error: string | null;
  apply: (code: string) => void;
  remove: () => void;
  /** Checks the code again, e.g. after an order was refused. */
  recheck: () => void;
}

export function useCoupon(items: CartItem[]): CouponState {
  const { status, authFetch } = useAuth();
  const [code, setCode] = useState<string | null>(null);
  const [quote, setQuote] = useState<{ key: string; code: string; discount: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    try {
      setCode(localStorage.getItem(COUPON_STORAGE_KEY));
    } catch {
      // Storage blocked — start without a code.
    }
  }, []);

  const bag = JSON.stringify(
    items.flatMap((item) =>
      item.productId ? [{ productId: item.productId, variantSku: item.id, quantity: item.quantity }] : [],
    ),
  );
  const key = `${code}|${status}|${attempt}|${bag}`;
  const hasItems = items.length > 0;

  useEffect(() => {
    if (!code || !hasItems || status === "loading") return;
    let stale = false;
    const timer = setTimeout(async () => {
      const request = status === "authenticated" ? authFetch : apiRequest;
      try {
        const result = await request<{ code: string; discount: number }>("/cart/coupon/quote", {
          method: "POST",
          body: `{"code":${JSON.stringify(code)},"items":${bag}}`,
        });
        if (stale) return;
        setQuote({ key, ...result });
        store(result.code);
      } catch (err) {
        if (stale) return;
        const reason = err instanceof ApiRequestError ? err.message : "Couldn't check this code. Please try again.";
        setError(`${code.toUpperCase()}: ${reason}`);
        setCode(null);
        setQuote(null);
        store(null);
      }
    }, DEBOUNCE_MS);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [key, code, status, bag, hasItems, authFetch]);

  const apply = useCallback((next: string) => {
    setError(null);
    setQuote(null);
    setCode(next.trim() || null);
  }, []);

  const remove = useCallback(() => {
    setError(null);
    setQuote(null);
    setCode(null);
    store(null);
  }, []);

  const recheck = useCallback(() => setAttempt((n) => n + 1), []);

  return {
    applied: code && quote ? { code: quote.code, discount: quote.discount } : null,
    checking: code !== null && hasItems && quote?.key !== key,
    error,
    apply,
    remove,
    recheck,
  };
}
