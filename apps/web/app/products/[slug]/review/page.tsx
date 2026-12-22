import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BuildYourKit from "../../../components/BuildYourKit/BuildYourKit";
import RelatedProducts from "../../../components/RelatedProducts/RelatedProducts";
import WriteReviewForm from "../../../components/WriteReview/WriteReviewForm";
import { getPdpProduct } from "../../../lib/pdp/getProduct";

// The static `review` segment wins over the sibling `[color]` route, so /products/{slug}/review
// is never read as a colour.

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ order?: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPdpProduct(slug);
  return {
    title: product ? `Review ${product.name}` : "Write a review",
    robots: { index: false, follow: false },
  };
}

export default async function WriteReviewPage({
  params,
  searchParams,
}: PageProps) {
  const { slug } = await params;
  const { order } = await searchParams;
  const product = await getPdpProduct(slug);
  if (!product) notFound();

  const productHref = `/products/${product.slug}`;
  const thumbnail = product.colors[0]?.images[0];

  return (
    <main className="flex flex-col pb-16 lg:pb-24">
      <div className="mx-auto flex w-full max-w-360 flex-col gap-16 px-4 pt-5 md:px-8 lg:gap-24 lg:px-12 lg:pt-6">
        <div className="flex flex-col gap-10 lg:gap-14">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 font-sans text-xs text-paper/80 lg:text-sm"
          >
            {product.breadcrumb.map((crumb, index) => (
              <span key={crumb.label} className="flex items-center gap-2">
                {index > 0 && <span aria-hidden="true">&gt;</span>}
                {crumb.href ? (
                  <Link href={crumb.href} className="hover:text-paper">
                    {crumb.label}
                  </Link>
                ) : (
                  <Link href={productHref} className="hover:text-paper">
                    {crumb.label}
                  </Link>
                )}
              </span>
            ))}
          </nav>

          <WriteReviewForm
            product={{
              id: product.id,
              slug: product.slug,
              name: product.name,
              image: thumbnail,
            }}
            orderId={order && /^[0-9a-f]{24}$/i.test(order) ? order : undefined}
          />
        </div>

        {product.buildYourKit.length > 0 && (
          <BuildYourKit items={product.buildYourKit} />
        )}
        {product.relatedProducts.length > 0 && (
          <RelatedProducts products={product.relatedProducts} />
        )}
      </div>
    </main>
  );
}
