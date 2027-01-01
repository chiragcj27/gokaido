# Gokaido — Build Checklist

Tracks Phase 1 (must-have) and Phase 2 (post-launch) scope from `CLAUDE.md`. Check items off as they land — this should reflect actual state, not intent. Backend items are verified working (type-checked + smoke-tested against the live DB). Storefront pages are being built against Figma as it arrives; hard-coded/placeholder data on those pages is tracked separately in `DUMMY_DATA.md`.

## Foundation

- [x] `packages/database` — Mongoose models: User, Product, Order, Cart, Address, Review, Coupon, RewardTransaction, Referral, Notification, CampaignBlast, BlogPost, plus Category, Subcategory, Color, Asset, HomepageSettings, Reel, Store, FranchiseEnquiry. (CampaignBlast is schema-only — no API uses it yet; Notification is the MSG91 send log)

## Phase 1 — Go Live

### 1. UI/UX & Branding
- [ ] Custom glove-shaped cursor
- [ ] Splash/intro animation
- [ ] Interactive mascot
- [ ] Page transitions
- [x] Mobile-first responsive shell — Navbar, Footer, search modal, and all built pages are responsive

### 2. Customer Journey
- [x] Guest browsing (no login wall) — homepage, collections, PDP, search, cart and guest checkout all work signed-out
- [x] Persistent cart — localStorage bag (`lib/cartStore.tsx`), mirrored into the server `Cart` at "Place Order" (`lib/checkout/placeOrder.ts`, guests via `X-Guest-Id`)
- [x] Recently viewed — per device (`lib/recentlyViewed.ts`, last 12), row on the product page; not synced to the account
- [x] Wishlist — backend + account Wishlist tab (list/remove)
- [x] Wishlist heart on product cards — `WishlistHeart` + `lib/wishlistStore.tsx` on every card (guests log in first, then it's saved). No heart on the product page itself yet
- [x] "Continue where you left off" — homepage row of recently viewed products, with a "Go to Bag" link when the bag has items

### 3. Homepage — `apps/web/app/page.tsx`
- [x] Hero banner — video/showcase from admin homepage settings (local files as fallback)
- [x] Featured categories — "Unify Your Kits" ring, from `GET /api/categories`
- [x] Bestsellers — homepage row + `/best-sellers`, from `GET /api/products?bestseller=true` (flagged in admin)
- [x] New arrivals row + `/new-arrivals` — products flagged in admin, the newest ones until some are
- [ ] About section — `/about-us` page built, copy/images are placeholders (see `DUMMY_DATA.md`)
- [x] Gallery — Reel showcase, admin-managed (`Reel` model + admin Reels page)
- [x] Testimonials — `CustomerReviews` section
- [x] Store locator — admin-managed (`Store` model + admin Stores page)
- [x] Floating WhatsApp button — number + message in Admin → Homepage (placeholder number until set)
- [ ] App download links + "Beyond the Medal" CTA — built, links are `#` pending client

### 4. Product Pages — `/products/{slug}` and `/products/{slug}/{colorSlug}`, API-backed (`lib/pdp/`)
- [x] SEO slug URLs — routing per "Product URLs, Variants & Google Shopping Feed" in CLAUDE.md
- [x] Region-based pricing — backend. **Not applied on the storefront** (base price is cached and rendered)
- [x] Image gallery — `ProductGallery`
- [x] Image zoom — full-screen view (`ProductGallery/ImageZoom.tsx`)
- [x] Size/colour selector — colour switches the URL, size is `?size=` applied client-side
- [x] Reviews/ratings display — reviews + rating histogram fetched from the API. "Talked about" and down-votes not collected
- [x] JSON-LD structured data — `Product` + offer-per-SKU in `ProductPageClient.tsx`
- [x] Open Graph / Twitter card metadata per product
- [x] Size guide modal (per-subcategory `sizeGuide`, store default as fallback) + before/after slider (placeholder images)
- [x] Related products + Build Your Kit
- [x] WhatsApp share button
- [x] MRP / strike-through price — optional `variant.mrp` (admin form + bulk upload)
- [ ] Per-product FAQs — currently store-wide defaults; needs an FAQ model/admin editor
- [ ] Delete `/sample-product/**` + `lib/dummyProduct.ts` once the dynamic PDP is signed off

### 5. Search & Discovery
- [x] Search + filters (category/subcategory/size/colour/price/sport) + sort + pagination — backend; hybrid keyword + semantic, see "Product Search" in CLAUDE.md
- [x] Search results page + search modal — `/search` is API-backed (dummy results only while the catalogue is empty / API down)
- [x] Collection pages — `/collections/[category]`, API-backed (`lib/collections/getCollection.ts`)
- [x] Navbar category menu from the API — `getCategories()`
- [x] Search suggestions/autocomplete — `GET /api/products/suggest`, shown in the search modal as you type (trending chips still admin-managed)
- [x] Recent searches — per-device (localStorage `gokaido:recent-searches`, last 5, `lib/search/recentSearches.ts`); recorded by the modal and by `/search` itself (shared links, Back, "Search without filters"), per-item remove + clear all. Not synced to the account across devices
- [x] AI natural language search — OpenAI embeddings (`text-embedding-3-small`) + `gpt-4.1-nano` query parsing into filters; EN/HI/MR/TA queries; inferred-filter chips + "closest matches" notice on `/search`
- [ ] Tune the semantic-match threshold (`MIN_COSINE_SIMILARITY` = 0.36 in `apps/api/src/services/productSearch.ts`) once the real catalogue is loaded — only tested on 2 products so far. Too high → vague queries miss; too low → irrelevant products at the tail

### 6. Cart & Checkout
- [x] Persistent cart, guest + user, merge on login — backend
- [x] Cart page — `/cart`. "Save for Later" moves the line to the wishlist (size/colour not kept)
- [x] One-page checkout — `/checkout` with Customer info → Review → Payment steps
- [x] Progress indicator — `CheckoutStepper`
- [x] Reward points redemption — gifts only (₹0 lines paid in points, `gifts` on `POST /api/orders`), per the client's rewards doc; atomic/race-tested. Checkout review step has the gift picker — see "Reward Points" in CLAUDE.md
- [x] Promo/coupon codes — backend (admin CRUD + cart apply/remove, all limits enforced)
- [x] Coupon entry in the cart — live discount in cart and checkout totals, re-checked when the bag changes and again when the order is placed (client confirmed coupons stay, Dec 2026)
- [ ] Delivery estimate on the PDP is made up (`DUMMY_DELIVERY_DAYS` + fixed desktop dates) — needs a courier API, or neutral copy
- [x] Multiple saved addresses — backend + account Addresses tab
- [x] Saved-address picker in checkout — logged-in customers pick a saved address (default preselected) or type a new one and optionally save it; order is placed by `addressId`
- [x] Payment integration — **ICICI Bank PG, not Razorpay**. Standard/redirect flow, secureHash verified live against UAT. See "Payment Gateway" in CLAUDE.md
- [x] Order creation from cart — atomic stock reservation (race-tested), guest + authenticated checkout, coupon consumption on payment success
- [x] Payment return pages — `/orders/{orderNumber}?status=…` (clears bag on success) + `/checkout/failed`
- [x] Retry payment for a failed order — `POST /api/orders/:id/retry-payment`
- [x] Payment method choice removed from checkout — ICICI's hosted page picks the method
- [ ] Invoice generation/download
- [x] Success sound on payment return — browsers may hold it until the first tap
- [x] Card "add to cart" on listings — opens a colour + size picker (`components/QuickAdd/`), also used by the account Wishlist tab. No Figma frame yet

### 7. User Account — `/account` (OTP login/signup for guests, tabbed dashboard once signed in)
- [x] OTP login (SMS via MSG91) — backend + `LoginSignup` UI. Admin portal uses email+password instead
- [x] Registration — backend + UI
- [x] My Orders (track) — backend + Orders tab. No customer cancel (client decision, Dec 2026): the team cancels from admin
- [x] My Addresses — backend + Addresses tab
- [x] Reward Points dashboard — `GET /api/users/me/rewards` (tier, available/pending/expiring) + `/reward-transactions`; account "Rewards" tab (no Figma frame yet). Expiry runs lazily + hourly in-process sweep
- [ ] Rewards tab + checkout gift picker — restyle when Figma frames arrive
- [x] Admin points adjustment — customer page in admin (`/customers/{id}`): add/deduct with a reason the customer sees, full points history, who made each change
- [x] Gift columns in product bulk upload — `isGift` (yes/no) + `giftMinTier` (prime/elite/gold), product-level, first row
- [x] Refer & Earn — backend `GET /api/users/me/referrals`
- [x] Refer & Earn UI — account "Refer & Earn" tab (code, `/account?ref=` sign-up link, WhatsApp/native share, referred friends with status); no Figma frame yet
- [x] Edit Profile (mutable fields only) — backend + Profile tab
- [x] Language settings — backend + Settings tab (also notification channel preferences)
- [x] Wishlist — backend + Wishlist tab

### 8. Product Reviews
- [x] Star rating + written review submission — `POST /api/reviews`, gated on a delivered order containing the product; one review per (order, product)
- [x] Photo/video upload — `mediaUrls`, via the `review` upload purpose (S3 presign)
- [x] Purchase-verified badge — `isVerifiedPurchase`
- [x] Helpful votes — `POST /api/reviews/:id/helpful`
- [x] Admin moderation (approve/reject) — `GET/PATCH /api/admin/reviews`; `Product.avgRating`/`reviewCount` recomputed on every change
- [x] Admin can add a review manually — `POST /api/admin/reviews` (partial unique index on `order`)
- [x] Review moderation UI in `apps/admin`
- [x] Review submission UI — `/products/{slug}/review`, linked from the PDP and delivered orders

### 9. CRM & Notifications
- [x] SMS OTP — backend
- [x] SMS order status — backend (MSG91 Flow; needs DLT templates + env IDs to go live)
- [x] WhatsApp order updates — backend (Meta Cloud API; needs Meta-approved templates + env names)
- [x] Email: order confirmation/status — backend (MSG91 email templates)
- [ ] Client-approved messages not built yet: payment failed, new-order alert to the team (recipients pending), review request, points expiring, out for delivery
- [ ] Email: registration (no email collected at signup) and invoice (blocked on invoice generation)
- [x] Abandoned cart recovery (WhatsApp, 1hr after) — code done, opt-in only. To go live: real number + permanent token + app secret in env, webhook configured, Marketing template approved

### 10. Multilingual
- [ ] EN/HI/MR/TA content plumbing (`next-intl` or similar) — no `[locale]` routing yet; every route currently sits at the root. Do this before the route tree grows further
- [ ] hreflang tags
- [ ] Language switcher in header
- [x] Language field on User — backend + Settings tab

### 11. Super Admin Panel — `apps/admin`, port 3002, email+password login gated to admin/superadmin. Seed an admin via `pnpm --filter @gokaido/api seed:admin`
- [x] Review moderation UI — list, approve/reject, manual add
- [x] Coupon management — full stack
- [x] Product management — full stack, with `cardImage`/`competitorImage` single-image fields and per-variant `MultiImageUpload`
- [x] Category & subcategory management — full stack, incl. subcategory size guides
- [x] Colour management — full stack (`Color` model, admin Colors page)
- [x] Bestsellers — admin page toggling `isBestseller`
- [x] Homepage settings — hero video/showcase uploads (`HomepageSettings` singleton)
- [x] Reels + Stores — full stack, feed the homepage/franchise sections
- [x] Franchise enquiries — public form at `/our-franchise` (rate-limited) + admin list/status/notes
- [x] Order management — full stack, guarded status transitions, admin cancel at any stage marked "Cancelled & Refunded" (refund handled outside the website, no ICICI refund call)
- [x] Asset store — full stack, pre-upload images and paste S3 URLs into the bulk sheet
- [x] Product bulk upload via Excel — `POST /api/products/bulk` + template download, wired into the Products page
- [x] Google Shopping feed export — `GET /api/feeds/google-shopping.xml`. `google_product_category` mapping still coarse (`apps/api/src/utils/googleCategory.ts`)
- [ ] CRM campaign management — backend + UI (`CampaignBlast` model exists, no API)
- [x] Blog/content management — admin Blog pages + `/api/blog-posts`
- [ ] Popup/banner management
- [ ] Flash sale timers
- [x] Store-wide FAQs — Admin → Homepage (per-product FAQs tracked under Product Pages)

### 12. Performance & Security
- [ ] Core Web Vitals pass (<3s load)
- [ ] Image compression + lazy loading audit
- [ ] SSL — deploy-time
- [x] CSRF/XSS protection — helmet + Origin check on writes, Mongo-operator key stripping, JSON error handler (no stacks), async-error routing, per-route + global write rate limits, escaped JSON-LD, security headers on web/admin. See "Security" in CLAUDE.md
- [ ] Bot protection — Cloudflare (free plan) in front at deploy, and/or Turnstile/reCAPTCHA on OTP send + enquiry forms (needs client's keys)
- [x] GDPR cookie consent banner — `components/CookieConsent/`

## Phase 2 — Post Launch

- [x] SEO (sitemap.xml, robots.txt) — per-page `metadata` already exists on most storefront routes
- [x] Google Shopping Feed — done in Phase 1
- [ ] Open Graph + Twitter Cards site-wide — done on the PDP only
- [ ] Referral program UTM tracking
- [ ] Flash sale banners
- [x] Blog section — `/blogs` + `/blogs/{slug}`
- [ ] GA4 e-commerce events
- [ ] Meta Pixel
- [ ] Google Tag Manager
- [ ] Exit intent popup
- [ ] WhatsApp chatbot (product queries / order status / size guide)
- [ ] Product recommendation engine
- [ ] Size assistant (height/weight → size)

## Infra / Cross-cutting

- [x] AWS S3 bucket + upload plumbing — `gokaido-web-storage` (versioned, SSE-S3, public reads under `public/*`), browser presigned uploads, scoped `gokaido-api-runtime` IAM user. Verified live end-to-end
- [ ] Gokaido's own OpenAI key + own MongoDB Atlas cluster before launch — search currently runs on ChandraPO's OpenAI key (shared bill) and the Atlas cluster is shared with Chandra (another client's data; its 2 vector indexes leave Gokaido 1 of the free tier's 3 search-index slots). After switching: set `OPENAI_API_KEY`/`MONGODB_URI`, run `pnpm --filter @gokaido/api search:indexes` then `search:backfill`
- [ ] Job scheduler (cron/queue) — not needed yet: reward-point expiry and abandoned-cart reminders are in-process sweeps (they don't run on Vercel)
- [ ] AWS EC2 deployment pipeline
- [ ] CI (lint/type-check on push)
- [ ] Replace remaining placeholder data — see `DUMMY_DATA.md`
