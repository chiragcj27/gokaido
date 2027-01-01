"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useState } from "react";
import RelatedProducts from "../RelatedProducts/RelatedProducts";
import { apiRequest } from "../../lib/auth/authStore";
import { useCart } from "../../lib/cartStore";
import { toRelatedProducts } from "../../lib/pdp/adapter";
import type { ApiColor, ApiListProduct } from "../../lib/pdp/apiTypes";
import type { RelatedProduct } from "../../lib/pdp/types";
import { readRecentlyViewed } from "../../lib/recentlyViewed";

interface Props {
  /** "home" is the homepage's "Continue Where You Left Off", with a link back to a bag in progress. */
  variant?: "home" | "product";
  /** The product being looked at. */
  excludeSlug?: string;
}

/** Row of products this device has viewed. Renders nothing when there are none (or the API is down). */
export default function RecentlyViewed({ variant = "product", excludeSlug }: Props) {
  const { itemCount } = useCart();
  const [products, setProducts] = useState<RelatedProduct[]>([]);

  useEffect(() => {
    const slugs = readRecentlyViewed().filter((slug) => slug !== excludeSlug);
    if (slugs.length === 0) {
      setProducts([]);
      return;
    }
    let cancelled = false;
    Promise.all([
      apiRequest<{ products: ApiListProduct[] }>(`/products?slugs=${encodeURIComponent(slugs.join(","))}&limit=20`),
      apiRequest<{ colors: ApiColor[] }>("/colors").catch(() => ({ colors: [] })),
    ])
      .then(([list, { colors }]) => {
        if (cancelled) return;
        const bySlug = new Map(toRelatedProducts(list.products, colors).map((p) => [p.slug, p]));
        // Most recent first; products that have since been removed drop out.
        setProducts(slugs.flatMap((slug) => bySlug.get(slug) ?? []));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [excludeSlug]);

  // The row arrives after load and pushes the page down, so the scroll-triggered
  // reveals below it have to be measured again.
  const shown = products.length > 0;
  useEffect(() => {
    if (!shown) return;
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.refresh(true);
  }, [shown]);

  if (!shown) return null;
  if (variant === "product") return <RelatedProducts title="Recently Viewed" products={products} />;

  return (
    <div className="mx-auto w-full max-w-360 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <RelatedProducts
        title="Continue Where You Left Off"
        products={products}
        action={itemCount > 0 ? { label: `Go to Bag (${itemCount})`, href: "/cart" } : undefined}
      />
    </div>
  );
}
