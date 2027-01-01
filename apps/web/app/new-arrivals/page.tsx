import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Bestsellers from "../components/Bestsellers/Bestsellers";
import Pagination from "../components/Pagination/Pagination";
import Faq from "../components/Faq/Faq";
import { getNewArrivals } from "../lib/catalog";
import { getStoreFaqs } from "../lib/homepage";

export const metadata: Metadata = {
  title: "New Arrivals",
};

/** Multiple of 4 so every full page fills the grid's four-column rows. */
const PAGE_SIZE = 24;

interface NewArrivalsPageProps {
  searchParams: Promise<{ page?: string | string[] }>;
}

function readPage(page: string | string[] | undefined) {
  const n = Number.parseInt((Array.isArray(page) ? page[0] : page) ?? "", 10);
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

const pageHref = (page: number) => (page > 1 ? `/new-arrivals?page=${page}` : "/new-arrivals");

export default async function NewArrivalsPage({ searchParams }: NewArrivalsPageProps) {
  const page = readPage((await searchParams).page);
  // Products flagged "new arrival" in admin; the newest ones until some are.
  const [results, faqs] = await Promise.all([getNewArrivals(PAGE_SIZE, page), getStoreFaqs()]);

  if (results.totalPages > 0 && page > results.totalPages) redirect(pageHref(results.totalPages));

  return (
    <main>
      <Bestsellers
        title="New Arrivals"
        layout="grid"
        products={results.products}
        footer={<Pagination page={page} totalPages={results.totalPages} hrefFor={pageHref} />}
      />
      <Faq faqs={faqs} />
    </main>
  );
}
