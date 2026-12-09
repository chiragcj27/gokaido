import type { Metadata } from "next";

// checkout/page.tsx is a client component, so its tab title is set here.
export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
