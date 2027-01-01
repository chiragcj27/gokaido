"use client";

import Link from "next/link";
import { useRef } from "react";
import PoppedCard from "../PoppedCard/PoppedCard";
import type { RelatedProduct } from "../../lib/dummyProduct";

export interface RelatedProductsProps {
  title?: string;
  products: RelatedProduct[];
  /** The link beside the title. */
  action?: { label: string; href: string };
}

function formatInr(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export default function RelatedProducts({
  title = "You Might Also Like",
  products,
  action = { label: "Shop All", href: "/collections" },
}: RelatedProductsProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollBy = (direction: 1 | -1) => {
    scrollRef.current?.scrollBy({ left: direction * 360, behavior: "smooth" });
  };

  return (
    <section className="flex flex-col gap-8">
      <div className="flex items-center justify-between gap-4">
        <h2 className="m-0 font-heading text-2xl font-bold text-paper max-lg:text-xl max-lg:font-semibold">{title}</h2>
        <div className="flex items-center gap-4">
          <Link href={action.href} className="shrink-0 font-sans text-sm text-paper/60 hover:text-paper max-lg:font-heading max-lg:font-semibold max-lg:text-paper max-lg:underline max-lg:underline-offset-4">
            {action.label}
          </Link>
          <div className="hidden gap-2 sm:flex">
            <button
              type="button"
              aria-label="Previous"
              onClick={() => scrollBy(-1)}
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-transparent text-paper transition-colors duration-200 hover:border-white/50"
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Next"
              onClick={() => scrollBy(1)}
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-transparent text-paper transition-colors duration-200 hover:border-white/50"
            >
              ›
            </button>
          </div>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex snap-x snap-mandatory gap-6 overflow-x-auto pb-2 max-md:-mx-4 max-md:scroll-px-4 max-md:gap-5 max-md:px-4"
      >
        {products.map((product) => (
          <div key={product.key} className="w-[72%] max-w-72 shrink-0 snap-start sm:w-80 sm:max-w-none">
            <PoppedCard
              variant="product"
              imageSrc={product.imageSrc}
              imageAlt={product.title}
              title={product.title}
              subtitle={product.subtitle}
              price={formatInr(product.price)}
              originalPrice={product.mrp > 0 ? formatInr(product.mrp) : undefined}
              colors={product.colors}
              href={`/products/${product.slug}`}
              wishlistId={product.id}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
