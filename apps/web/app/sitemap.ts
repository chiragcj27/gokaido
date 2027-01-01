import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getBlogPosts } from "./lib/blogs";
import { getEvents } from "./lib/events";
import { apiGet } from "./lib/pdp/api";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const TTL = 3600;
const PAGE_SIZE = 100;

const STATIC_PATHS = [
  "",
  "/best-sellers",
  "/new-arrivals",
  "/about-us",
  "/our-franchise",
  "/become-a-distributor",
  "/contact-us",
  "/events",
  "/blogs",
  "/privacy-policy",
  "/terms-of-service",
  "/cookie-policy",
];

interface SlugAndDate {
  slug: string;
  updatedAt?: string;
}

/** Every active product. Colour pages are left out: they're canonicalised to the base product URL. */
async function allProducts(): Promise<SlugAndDate[]> {
  const products: SlugAndDate[] = [];
  for (let page = 1, totalPages = 1; page <= totalPages; page++) {
    const res = await apiGet<{ products: SlugAndDate[]; pagination: { totalPages: number } }>(
      `/products?page=${page}&limit=${PAGE_SIZE}`,
      { revalidate: TTL, tags: ["products"] },
    );
    products.push(...res.products);
    totalPages = res.pagination.totalPages;
  }
  return products;
}

async function allBlogSlugs(): Promise<string[]> {
  const first = await getBlogPosts(1, 50);
  const rest = await Promise.all(
    Array.from({ length: Math.max(first.totalPages - 1, 0) }, (_, i) => getBlogPosts(i + 2, 50)),
  );
  return [first, ...rest].flatMap((page) => page.posts.map((post) => post.slug));
}

// Real content only, never the dummy fallbacks. Built on request (from cached
// fetches), so a build without the API can't freeze an empty one. If the API
// is down this errors and crawlers keep the last copy, which beats telling
// them every product is gone.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const [products, { categories }, blogSlugs, events] = await Promise.all([
    allProducts(),
    apiGet<{ categories: SlugAndDate[] }>("/categories", { revalidate: TTL, tags: ["categories"] }),
    allBlogSlugs(),
    getEvents(),
  ]);

  return [
    ...STATIC_PATHS.map((path) => ({ url: `${SITE_URL}${path}` })),
    ...categories.map((c) => ({ url: `${SITE_URL}/collections/${c.slug}` })),
    ...products.map((p) => ({
      url: `${SITE_URL}/products/${p.slug}`,
      ...(p.updatedAt && { lastModified: p.updatedAt }),
    })),
    ...blogSlugs.map((slug) => ({ url: `${SITE_URL}/blogs/${slug}` })),
    ...events.map((e) => ({ url: `${SITE_URL}/events/${e.slug}` })),
  ];
}
