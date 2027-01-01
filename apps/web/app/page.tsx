import Link from "next/link";
import Hero from "./components/Hero/Hero";
import UnifyKits from "./components/UnifyKits/UnifyKits";
import Bestsellers from "./components/Bestsellers/Bestsellers";
import RecentlyViewed from "./components/RecentlyViewed/RecentlyViewed";
import PresenceMap from "./components/PresenceMap/PresenceMap";
import AppDownload from "./components/AppDownload/AppDownload";
import StoreLocator from "./components/StoreLocator/StoreLocator";
import ReelShowcase from "./components/ReelShowcase/ReelShowcase";
import BeyondTheMedal from "./components/BeyondTheMedal/BeyondTheMedal";
import { getStores } from "./lib/stores";
import { DUMMY_REELS, getReels } from "./lib/reels";
import { getHomepageSettings } from "./lib/homepage";
import { getBestsellers, getCategories, getNewArrivals } from "./lib/catalog";
import { CATEGORY_PLACEHOLDER_IMAGE } from "./lib/fallbacks";

export default async function Home() {
  // Every source below falls back to placeholder data (lib/fallbacks.ts) when the API is down or
  // has nothing yet, so the page never renders an empty section.
  const [settings, stores, reels, categories, bestsellers, newArrivals] = await Promise.all([
    getHomepageSettings(),
    getStores(),
    getReels(),
    getCategories(),
    getBestsellers(4),
    getNewArrivals(4),
  ]);

  return (
    <main>
      <Hero
        // Local /hero/* files are the placeholder until admin uploads real
        // assets via the Homepage settings page — see apps/web/public/hero/.
        videoUrl={settings.heroVideoUrl ?? "/hero/hero-reel.mp4"}
        posterUrl={settings.heroVideoPosterUrl ?? "/hero/hero-reel-poster.jpg"}
        // The local vertical file is a crop of the local reel, so it's only a
        // fallback while the reel is local too — paired with an uploaded reel
        // it'd crossfade into different footage. No vertical cut → phones
        // cover-crop the main reel.
        mobileVideoUrl={settings.heroMobileVideoUrl ?? (settings.heroVideoUrl ? undefined : "/hero/hero-reel-vertical.mp4")}
        backgroundUrl={settings.heroBackgroundImageUrl ?? "/hero/hero.webp"}
        mobileBackgroundUrl={settings.heroMobileBackgroundImageUrl ?? "/hero/hero-mobile-stage.webp"}
        showcaseImages={
          settings.heroShowcaseImages.length > 0
            ? settings.heroShowcaseImages
            : ["/hero/showcase-1.png", "/hero/showcase-2.png", "/hero/showcase-3.png"]
        }
      >
        {/* Directly under the reel's full-screen end box. z-25 keeps it above
            the hero's fixed video layer (z-20). */}
        <div className="relative z-[25]">
          <UnifyKits
            categories={categories.map((c) => ({ name: c.name, image: c.image ?? CATEGORY_PLACEHOLDER_IMAGE, href: c.href }))}
            backgroundUrl="/home/unify_your_kits_bg.webp"
            mobileBackgroundUrl="/home/unify_your_kits_bg_mobile.webp"
          />
        </div>
      </Hero>
      <Bestsellers products={bestsellers.products} shopAllHref="/best-sellers" />
      {/* Returning visitors only: nothing is rendered until this device has viewed a product. */}
      <RecentlyViewed variant="home" />
      <Bestsellers
        title="New Arrivals"
        // Phones have their own "Shop All" beside the heading.
        subtitle={
          <Link href="/new-arrivals" className="underline underline-offset-4 hover:text-paper max-md:hidden">
            Shop All
          </Link>
        }
        products={newArrivals.products}
        mobileTitle="Meet What’s New"
        shopAllHref="/new-arrivals"
      />
      <PresenceMap />
      {/* Links are set in admin → Homepage; "#" until they're filled in. */}
      <AppDownload playStoreUrl={settings.playStoreUrl ?? "#"} appStoreUrl={settings.appStoreUrl ?? "#"} />
      <StoreLocator stores={stores} />
      <ReelShowcase reels={reels.length > 0 ? reels : DUMMY_REELS} />
      {/* Also set in admin → Homepage. */}
      <BeyondTheMedal ctaHref={settings.beyondTheMedalUrl ?? "#"} />
    </main>
  );
}
