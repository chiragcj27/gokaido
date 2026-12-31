"use client";

import { useWishlist } from "../../lib/wishlistStore";

/** Heart toggle for a product card. Safe inside a card that is itself a link. */
export default function WishlistHeart({
  productId,
  name,
  className,
  size = 18,
}: {
  productId: string;
  name: string;
  className: string;
  size?: number;
}) {
  const { has, toggle } = useWishlist();
  const saved = has(productId);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`Save ${name} to wishlist`}
      onClick={(event) => {
        event.preventDefault();
        toggle(productId);
      }}
      className={`inline-flex cursor-pointer items-center justify-center border-0 p-0 text-paper/80 aria-pressed:text-red ${className}`}
    >
      <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
        <path
          d="M12 20.3S3.5 15.4 1.6 10.4C.3 7 2 3.7 5.3 3.1c2-.4 4 .5 5.4 2.3l1.3 1.6 1.3-1.6c1.4-1.8 3.4-2.7 5.4-2.3 3.3.6 5 3.9 3.7 7.3C20.5 15.4 12 20.3 12 20.3z"
          fill={saved ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
