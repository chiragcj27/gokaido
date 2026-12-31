import type { Metadata } from "next";
import Navbar from "./components/Navbar/Navbar";
import Footer from "./components/Footer/Footer";
import SiteFooter from "./components/Footer/SiteFooter";
import CartToast from "./components/CartToast/CartToast";
import WhatsAppButton from "./components/WhatsAppButton/WhatsAppButton";
import CookieConsent from "./components/CookieConsent/CookieConsent";
import { CartProvider } from "./lib/cartStore";
import { WishlistProvider } from "./lib/wishlistStore";
import { QuickAddProvider } from "./components/QuickAdd/QuickAdd";
import CartSync from "./lib/cartSync";
import { AuthProvider } from "./lib/auth/authStore";
import { getBestsellers, getCategories } from "./lib/catalog";
import { getTrendingSearches, getWhatsAppContact } from "./lib/homepage";
import { geist, montserrat, roboto } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  // Base for every relative canonical / Open Graph URL in page metadata.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  // Every tab reads "<page name> | GOKAIDO" (keyword first, for search results); pages set just
  // their own name. The homepage uses the descriptive default instead of "Home".
  title: {
    default: "GOKAIDO | Karate, Boxing & Taekwondo Equipment",
    template: "%s | GOKAIDO",
  },
  description: "Gokaido — martial arts equipment for Karate, Boxing and Taekwondo.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Navbar data — each falls back to placeholders (lib/fallbacks.ts) if the API is down or empty.
  const [categories, trendingSearches, bestsellers, whatsapp] = await Promise.all([
    getCategories(),
    getTrendingSearches(),
    getBestsellers(4),
    getWhatsAppContact(),
  ]);

  return (
    <html lang="en" className={`${montserrat.variable} ${roboto.variable} ${geist.variable}`}>
      <body className="bg-ink font-sans text-paper antialiased">
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <QuickAddProvider>
                <CartSync />
                <Navbar
                  categories={categories.map((c) => ({ key: c.slug, label: c.name, href: c.href }))}
                  trendingSearches={trendingSearches}
                  bestsellers={bestsellers.products}
                />
                {children}
                <CartToast />
                <WhatsAppButton number={whatsapp.number} message={whatsapp.message} />
                <CookieConsent />
                <SiteFooter>
                  <Footer />
                </SiteFooter>
              </QuickAddProvider>
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
