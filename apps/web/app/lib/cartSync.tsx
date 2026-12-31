"use client";

// Keeps a server copy of a logged-in customer's bag (PUT /api/cart). The
// localStorage bag stays the one the site works from; the copy is what the
// abandoned-bag reminder reads, and what /cart reopens on another device.

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useAuth } from "./auth/authStore";
import { useCart, type CartItem } from "./cartStore";

const DEBOUNCE_MS = 1500;

// Checkout rebuilds the server cart line by line (placeOrder.ts), so syncing
// is held back while it does.
let paused = false;
let inFlight: Promise<unknown> = Promise.resolve();

export async function pauseCartSync(): Promise<void> {
  paused = true;
  await inFlight;
}

export function resumeCartSync(): void {
  paused = false;
}

export default function CartSync() {
  const { items, hydrated, restoreItems } = useCart();
  const { status, authFetch } = useAuth();
  const onCartPage = usePathname() === "/cart";
  // An empty bag is only synced if this page saw it full: an empty bag on a
  // new device must not wipe the one saved from another.
  const hadItems = useRef(false);
  const checkedSaved = useRef(false);

  useEffect(() => {
    // Back from the payment page out of the browser's page cache.
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) resumeCartSync();
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  useEffect(() => {
    if (status !== "authenticated") {
      hadItems.current = false;
      checkedSaved.current = false;
      return;
    }
    const lines = items.flatMap((item) =>
      item.productId ? [{ productId: item.productId, variantSku: item.id, quantity: item.quantity }] : [],
    );
    if (lines.length === 0 && !hadItems.current) return;
    if (lines.length > 0) hadItems.current = true;

    const timer = setTimeout(() => {
      if (paused) return;
      // Best effort: the next change (or visit) sends the whole bag again.
      inFlight = inFlight.then(() =>
        paused ? undefined : authFetch("/cart", { method: "PUT", body: JSON.stringify({ items: lines }) }).catch(() => {}),
      );
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [items, status, authFetch]);

  // Opening /cart with nothing in this browser (e.g. from the WhatsApp
  // reminder, on a phone): bring back the saved bag. Checked once, so a bag
  // emptied by hand stays empty.
  useEffect(() => {
    if (!onCartPage || !hydrated || status !== "authenticated" || checkedSaved.current) return;
    checkedSaved.current = true;
    if (items.length > 0 || hadItems.current) return;
    authFetch<{ items: CartItem[] }>("/cart/saved")
      .then((saved) => restoreItems(saved.items))
      .catch(() => {});
  }, [onCartPage, hydrated, status, items, authFetch, restoreItems]);

  return null;
}
