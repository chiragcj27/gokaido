# Dummy / Placeholder Data Tracker

Every place the storefront (`apps/web`) shows hard-coded, fake, or stubbed data that must become dynamic before launch. **Keep this current:** add a row when you introduce dummy data, delete the row when you wire the real source.

Paths are relative to `apps/web/app/`. Line numbers are approximate — search for the named constant.

## 🟡 Dynamic with dummy fallback

These are wired to the real source; the dummy only shows when the API is unreachable or has nothing yet, and disappears on its own once real data exists. All placeholders live in `lib/fallbacks.ts`; fetchers in `lib/catalog.ts` / `lib/homepage.ts`.

| Where | Real source | Fallback shown when |
|---|---|---|
| Homepage Bestsellers row, `/best-sellers` (paginated), search modal "Bestsellers", cart "You May Also Like" | `getBestsellers()` → `GET /api/products?bestseller=true` (flag in admin → Bestsellers) | No product is flagged bestseller, or API down |
| Navbar category menu, homepage "Unify Your Kits" ring | `getCategories()` → `GET /api/categories` (name, `image`, links to `/collections/{slug}`) | No active categories, or API down — dummies link to the sample `/collections` |
| `/collections` | Redirects to the first category with products | Sample Karate page (`collections/page.tsx`) while no category has products |
| `/search` | `GET /api/products?search=&sort=relevance` | Catalogue is empty or API down (`lib/search/dummySearch.ts`) — a real no-match on a populated catalogue shows "no results" |
| Search modal trending chips + typewriter placeholder | Admin → Homepage → Trending searches | None saved (`DUMMY_TRENDING_SEARCHES`) |
| `/our-franchise` store list (`our-franchise/StoreList.tsx`) | `getStores()` → `GET /api/stores` (Admin → Stores: city, address, phone, Google Maps link, "Head office" flag, order) | No active stores, or API down — `DUMMY_STORES` is the design's 15 stores, each with the same placeholder phone `9820222848` and a Maps *search* in place of a real link. |
| `/our-franchise` photo strip (`our-franchise/StoreGallery.tsx`) | Each active store's photo (Admin → Stores → Store photo) | No store has a photo — repeats the design's one store-interior shot (`public/our-franchise/store-interior.webp`) |
| `/events` scroller + `/events/{slug}` detail pages (`lib/events.ts` `loadEvents()`) | `getEvents()` → `GET /api/events` (Admin → Events: name, year, type, about, dates, place, sport, recognition, hosted by, photos, order) | No visible event with a photo, or API down — `DUMMY_EVENTS`: WGKF 2026 with real text but About-Us timeline photos standing in, plus four "Event Name" / lorem placeholders. Dummy slugs 404 once any real event exists |
| FAQs on every PDP, `/best-sellers`, `/search` | Admin → Homepage → Store FAQs | None saved (`DEFAULT_FAQS` in `lib/pdp/defaults.ts`) |
| Floating WhatsApp button (`components/WhatsAppButton/`, every page) | Admin → Homepage → WhatsApp number + prefilled message | Not set — `DUMMY_WHATSAPP_NUMBER` (the placeholder store phone `9820222848`) and `DUMMY_WHATSAPP_MESSAGE` |
| `<BeyondTheMedal>` CTA, `<AppDownload>` store buttons | Admin → Homepage links | Not set — renders `href="#"` |
| `lib/reels.ts` — `DUMMY_REELS` | Admin → Reels | No reels |
| Hero `/hero/*` files | Admin → Homepage hero uploads | Not uploaded |
| Hero mobile vertical reel `/hero/hero-reel-vertical.mp4` — a low-res centre crop of `hero-reel.mp4`, for testing the phone crossfade only | Admin → Homepage → Hero video (mobile, vertical); needs a real 9:16 cut from the client | No vertical video uploaded **and** no hero video uploaded |
| `/blogs` list + `/blogs/{slug}` (`blogs/page.tsx`, `blogs/[slug]/page.tsx`) | Admin → Blog (`GET /api/blog-posts`, `GET /api/blog-posts/:slug` — published posts only) | No published post, or API down — `DUMMY_BLOG_POSTS`: 13 filler titles, lorem HTML body, existing site photos reused. Dummy slugs 404 once any real post exists |
| `lib/pdp/defaults.ts` — `DEFAULT_SIZE_GUIDE` | Subcategory `sizeGuide` in admin | Subcategory has none |

## Product listings

| Where | What's fake | Real source |
|---|---|---|
| `components/Bestsellers`, `CollectionScroll` — `onAddToCart` | Card "add to cart" just `console.log`s | Needs a size picker (or open PDP) then cart store |

## Homepage sections

| Where | What's fake | Real source |
|---|---|---|
| `components/PresenceMap/PresenceMap.tsx` | Map art + stats baked into flat mockup PNGs | Designer's layered SVG + real numbers |

## Product page

| Where | What's fake | Real source |
|---|---|---|
| `lib/dummyProduct.ts` + `sample-product/**` | Entire hard-coded sample PDP at `/sample-product/karate-guards` | Delete once the Figma-final dynamic PDP is signed off (see CLAUDE.md) |
| `components/SizeGuide/SizeGuide.tsx` — `PLACEHOLDER` | Before/after slider placeholder images (sample product only — the intro copy and stats are now per-product `protectionDescription` / `protectionStats`) | `competitorImage` / `cardImage` per product |
| `components/BuildYourKit/BuildYourKit.tsx` | Lorem ipsum description copy | Copy from client |
| `components/ProductInfo/ProductInfo.tsx` — `DUMMY_DELIVERY_DAYS` | Mobile pincode check accepts any 6-digit pincode and always promises "Express Delivery By" today + 4 days; desktop shows a fixed "Tue, 1 Sept - Wed, 2 Sept" line | Courier serviceability/ETA API by pincode |

## About Us

| Where | What's fake | Real source |
|---|---|---|
| `about-us/StatsTrail.tsx` — `IMAGES` | Placeholder photos | Client's brand/story images |
| `public/about/founder-note-front.webp` (`about-us/FounderNote.tsx`) | Card front cropped from a design screenshot, with "TAP TO OPEN" baked in | Full-res export from the design team |
| `become-a-distributor/FranchiseSignup.tsx` — form intro/thanks copy; `components/EnquiryForm/EnquiryForm.tsx` — `SOURCES` | "Sign up today" intro copy and the "How did you hear about us?" options are ours | Copy/options from client (keep options in sync with `FRANCHISE_ENQUIRY_SOURCES` in the database package) |
| `contact-us/page.tsx` — enquiry form intro/thanks copy | Written by us; the rest of the page copy is from the design | Copy from client |

## Our Franchise

| Where | What's fake | Real source |
|---|---|---|
| `our-franchise/WorldMap.tsx` — `STATS`, `DOTS`/`PINS` | "4 Countries / 50+ Years / 10,000+ Dojos / 20+ Stores" and the pin positions are drawn into the design, not computed from the store list | Confirm the figures with the client; pins would need lat/long per store to be dynamic |
| Design store list — Baroda | The design gives Baroda the same address as Surat (copied into the fallback as-is; the live DB has the same) | Real Baroda address from client, entered in Admin → Stores |

## Legal pages

| Where | What's fake | Real source |
|---|---|---|
| `lib/legal.ts` — `LEGAL_CONTACT` (`/privacy-policy`, `/terms-of-service`, `/cookie-policy`) | Grievance Officer name, grievance email and working hours are `null` and render "To be updated"; support email (`gokaidoorders@gmail.com`) and phone (`+91-9820585200`) are copied from the footer, not confirmed for legal use | Client (blanks marked "[PLEASE MENTION …]" in their lawyer's Privacy Policy / T&C docs) |
| `lib/legal.ts` — `LEGAL_LAST_UPDATED` | Set to the date we adapted the docs | Client's effective date |
| `next.config.ts` — `NEXT_PUBLIC_SITE_URL` (website address in the legal pages, canonicals, JSON-LD) | Not set on Vercel, so it uses the project's Vercel address; `localhost:3000` in local dev | Set `NEXT_PUBLIC_SITE_URL` to the client's real domain in the hosting env before launch, then rebuild |
| `terms-of-service/page.tsx` — section 13 Returns | Lawyer's 7-day return/exchange wording, kept as-is; conflicts with the "no returns" policy noted in CLAUDE.md Reward Points | Client to confirm which applies |

## Stubbed behaviour (not data, but fake)

| Where | What's fake | Real behaviour |
|---|---|---|
| `components/Checkout/PaymentStep.tsx` — method choice + UPI ID | UPI/Card/Net Banking selection and the UPI ID field aren't sent anywhere — ICICI's hosted page offers every method itself | Drop the field, or pass a preferred `paymode` to `initiateSale` if ICICI supports it |
| `cart/page.tsx` — save-for-later & discount code | `console.log` only | Wishlist API / cart coupon apply API (both exist in backend) |
| `components/Bestsellers`, `CollectionScroll` — `onAddToCart` | Card "add to cart" just `console.log`s | Needs a size picker (or open PDP) then cart store |
| `components/PoppedCardShowcase/PoppedCardShowcase.tsx` | Dev showcase with dummy cards — not imported anywhere | Delete when no longer needed |
