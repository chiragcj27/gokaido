"use client";

// Client-side cart state, persisted to localStorage. This is the bag the site
// works from; logged-in customers also get a server copy (lib/cartSync.tsx).

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

const STORAGE_KEY = "gokaido:cart";
/** The discount code on the bag (lib/coupon.ts); dropped with the bag once an order is paid. */
export const COUPON_STORAGE_KEY = "gokaido:coupon";

export const FREE_SHIPPING_THRESHOLD = 5000;

export interface CartItem {
  /** Variant SKU. */
  id: string;
  /** Product Mongo `_id`, needed to mirror the line into the server cart at checkout. Missing on
   * lines added before this field existed, or from the sample product — those can't be ordered. */
  productId?: string;
  productSlug: string;
  name: string;
  category: string;
  imageSrc: string;
  size: string;
  color: string;
  quantity: number;
  price: number;
}

export interface AddCartItemInput extends Omit<CartItem, "quantity"> {
  quantity?: number;
}

/** The most recent add, for the "added to bag" toast. `key` changes on every add so repeat adds re-trigger it. */
export interface CartAddEvent {
  key: number;
  item: AddCartItemInput;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  /** The saved bag has been read from localStorage, so an empty `items` really means empty. */
  hydrated: boolean;
  /** Total units across all lines — what the navbar badge shows. */
  itemCount: number;
  lastAdded: CartAddEvent | null;
  dismissLastAdded: () => void;
  addItem: (item: AddCartItemInput) => void;
  updateQuantity: (id: string, quantity: number) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
  /** Fills an empty bag with previously saved lines; does nothing if it already has items. */
  restoreItems: (items: CartItem[]) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [lastAdded, setLastAdded] = useState<CartAddEvent | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      // localStorage unavailable (e.g. private browsing) — start with an empty cart
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // localStorage unavailable — cart just won't persist across reloads
    }
  }, [items, hydrated]);

  const addItem = useCallback((item: AddCartItemInput) => {
    setItems((prev) => {
      const existing = prev.find((line) => line.id === item.id);
      if (existing) {
        return prev.map((line) =>
          line.id === item.id ? { ...line, quantity: line.quantity + (item.quantity ?? 1) } : line,
        );
      }
      return [...prev, { ...item, quantity: item.quantity ?? 1 }];
    });
    setLastAdded({ key: Date.now(), item, quantity: item.quantity ?? 1 });
  }, []);

  const dismissLastAdded = useCallback(() => setLastAdded(null), []);

  const updateQuantity = useCallback((id: string, quantity: number) => {
    setItems((prev) => prev.map((line) => (line.id === id ? { ...line, quantity } : line)));
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((line) => line.id !== id));
  }, []);

  const clearCart = useCallback(() => {
    // Also clear storage directly: a child calling this on mount runs before the
    // hydration effect above, which would otherwise reload the old items.
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(COUPON_STORAGE_KEY);
    } catch {
      // localStorage unavailable — nothing persisted to clear
    }
    setItems([]);
  }, []);

  const restoreItems = useCallback((saved: CartItem[]) => {
    setItems((prev) => (prev.length > 0 ? prev : saved));
  }, []);

  const itemCount = useMemo(() => items.reduce((sum, line) => sum + line.quantity, 0), [items]);

  const value = useMemo(
    () => ({
      items,
      hydrated,
      itemCount,
      lastAdded,
      dismissLastAdded,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      restoreItems,
    }),
    [items, hydrated, itemCount, lastAdded, dismissLastAdded, addItem, updateQuantity, removeItem, clearCart, restoreItems],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within a CartProvider");
  return context;
}
