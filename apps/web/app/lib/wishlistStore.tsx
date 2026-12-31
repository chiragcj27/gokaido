"use client";

// Which products the logged-in customer has on their wishlist, shared by every heart on the site.
// The list itself (names, prices, photos) is loaded by the account Wishlist tab.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ApiRequestError, useAuth } from "./auth/authStore";

interface WishlistContextValue {
  has: (productId: string) => boolean;
  /** Adds or removes a product, updating hearts at once and undoing it if the API call fails (then rethrows). */
  setSaved: (productId: string, saved: boolean) => Promise<void>;
  /** Heart tap. Guests go to login first and the product is saved once they're signed in. */
  toggle: (productId: string) => void;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { status, authFetch } = useAuth();
  const router = useRouter();
  const [ids, setIds] = useState<ReadonlySet<string>>(new Set());
  // Product a guest tapped before being sent to login.
  const pending = useRef<string | null>(null);

  const mark = useCallback((productId: string, saved: boolean) => {
    setIds((prev) => {
      const next = new Set(prev);
      if (saved) next.add(productId);
      else next.delete(productId);
      return next;
    });
  }, []);

  const setSaved = useCallback(
    async (productId: string, saved: boolean) => {
      mark(productId, saved);
      try {
        await authFetch(`/users/me/wishlist/${productId}`, { method: saved ? "POST" : "DELETE" });
      } catch (err) {
        mark(productId, !saved);
        throw err;
      }
    },
    [authFetch, mark],
  );

  useEffect(() => {
    if (status !== "authenticated") {
      setIds(new Set());
      return;
    }
    let cancelled = false;
    authFetch<{ productIds: string[] }>("/users/me/wishlist/ids")
      .then(({ productIds }) => {
        if (!cancelled) setIds(new Set(productIds));
      })
      .catch(() => {})
      .finally(() => {
        const productId = pending.current;
        if (cancelled || !productId) return;
        pending.current = null;
        setSaved(productId, true).catch(() => {});
      });
    return () => {
      cancelled = true;
    };
  }, [status, authFetch, setSaved]);

  const toggle = useCallback(
    (productId: string) => {
      const goToLogin = () => {
        pending.current = productId;
        const here = window.location.pathname + window.location.search;
        router.push(`/account?next=${encodeURIComponent(here)}`);
      };
      if (status === "guest") return goToLogin();
      setSaved(productId, !ids.has(productId)).catch((err) => {
        // Session expired, or a tap before the page knew the visitor is a guest.
        if (err instanceof ApiRequestError && err.status === 401) goToLogin();
      });
    },
    [status, ids, setSaved, router],
  );

  const value = useMemo(() => ({ has: (id: string) => ids.has(id), setSaved, toggle }), [ids, setSaved, toggle]);
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) throw new Error("useWishlist must be used within a WishlistProvider");
  return context;
}
