# Gokaido D2C Website

Gokaido is a martial arts equipment brand (Karate, Boxing, Taekwondo) building a D2C ecommerce website. This is a **freelance project** — UI/UX is handled by a separate design team delivering Figma files; we handle all development.

## Monorepo Structure

```
apps/
  web/        — Next.js 15 (React 19) customer storefront, port 3000
  admin/      — Next.js 15 (React 19) internal admin portal, port 3002
  api/        — Express.js backend, port 3001
packages/
  database/   — Shared Mongoose models, built to dist/
```

- Package manager: **pnpm** with workspaces
- Build orchestration: **Turborepo**
- Internal package imports: `@gokaido/database`, `@gokaido/api`, `@gokaido/web`

## Tech Stack

| Layer | Choice |
|---|---|
| Frontend | Next.js 15, React 19, TypeScript |
| Backend | Node.js, Express 4, TypeScript |
| Database | MongoDB via Mongoose 8 |
| Assets | AWS S3 |
| Deployment | AWS EC2 |
| Payments | ICICI Bank Payment Gateway (UPI, Card, Net Banking) |
| Notifications | MSG91 (SMS/OTP, Email), Meta WhatsApp Cloud API, Firebase (Push) |

## Key Architecture Decisions

- **Website backend is completely separate from the Gokaido app backend** — no shared DB, no shared auth, no shared reward points
- OTP login is independent (not shared with mobile app)
- Reward points are website-only (not synced with app)
- Coach / Wholesale users → show popup with QR code to download app (no web flow for them)
- Name and mobile number **cannot be changed** after registration
- Browser push notifications: **deprioritized** (low allow-rate)
- Google CAPTCHA / Cloudflare free plan for bot protection
- Dojo creation (IKEA-style room builder) — **out of scope**
- Screenshot restriction — **not possible on web**
- Languages: **English, Hindi, Marathi, Tamil** (`/en`, `/hi`, `/mr`, `/ta`)

## Product URLs, Variants & Google Shopping Feed

Decided ahead of the PDP build (frontend not started yet, blocked on Figma) so the routing, JSON-LD, and feed all agree on one model. Researched against Google's own ecommerce SEO docs and Merchant Center spec — see sources in the conversation that decided this, or re-verify at https://developers.google.com/search/docs/specialty/ecommerce/designing-a-url-structure-for-ecommerce-sites and https://support.google.com/merchants/answer/6324507.

**One `Product` document per style, holding every color × size as `variants[]`** (already the shape of `packages/database/src/models/product.ts` — no schema change needed for any of this).

**Color gets its own URL path segment; size stays a query param, never a path segment.** Color has real search intent ("red karate gi") and usually a distinct photo; size doesn't ("gi size M" isn't a search anyone does), so giving it a URL only dilutes ranking for no benefit.

```
/en/products/{slug}                       — base product, canonical, default color
/en/products/{slug}/{colorSlug}           — color-specific, own OG image/title, canonicalizes back to base
/en/products/{slug}/{colorSlug}?size={s}  — deep-link target for ads/feed, still canonical → base
```

Note this is `/{slug}/{colorSlug}` (a real path segment), **not** `/{slug}-{colorSlug}` (hyphen-concatenated) — CLAUDE.md originally sketched the hyphenated form as an illustrative example, but resolving a hyphenated composite back into `{slug, color}` at request time is ambiguous (colors with hyphens, slug-prefix collisions) unless the composite is precomputed and stored. A real path segment needs no parsing and no extra stored field. If the hyphenated look is wanted for branding, it's still doable — just needs the composite slug stored per color at write time rather than parsed at read time.

Every color page's `<link rel="canonical">` points at the base `/en/products/{slug}` — this is Google's own recommendation for variant URLs (consolidate ranking signal on one page rather than having variants "fight each other"). Repeat the same base+color+size structure under `/hi/`, `/mr/`, `/ta/` with per-language self-canonical + hreflang cross-links.

**JSON-LD** on each color page: one `Product` block, `offers: []` with one `Offer` per size-SKU on that color (sku, price, availability, deep-link URL) — same shape as the feed below, one source of truth.

**Google Shopping feed** — live at `GET /api/feeds/google-shopping.xml` (`apps/api/src/controllers/feed.controller.ts`), public/unauthenticated since Google's fetcher can't hold a token. One feed `<item>` per **SKU** (Google requires variants as separate entries, not consolidated — a 3-size × 3-color product is 9 items):

| Feed field | Source |
|---|---|
| `g:id` | `variant.sku` |
| `g:item_group_id` | `product.slug` — ties all colors/sizes of one style together, drives the swatch UI in Shopping results |
| `link` | `{SITE_URL}/products/{slug}/{colorSlug}?size={size}` |
| `g:image_link` | `variant.images[0]` falling back to `product.images[0]` |
| `g:price` | `variant.basePrice` — the default/national price, **not** a region override. GMC feeds are single-price-per-country; region-based pricing stays a site-only feature |
| `g:sale_price` | Only when `variant.mrp > variant.basePrice`: then `g:price` is the MRP and `g:sale_price` is `basePrice`, so Shopping shows the strike-through. No MRP (or MRP = price) → `g:price` alone, as above |
| `g:availability` | `in_stock` if `stock > 0 && isActive`, else `out_of_stock` |
| `g:color`, `g:size` | direct from the variant |
| `g:brand` | `"Gokaido"` |
| `g:mpn` | `variant.sku`, with `g:identifier_exists: no` (no GTINs for a small manufacturer's own gear) |
| `g:google_product_category` | `apps/api/src/utils/googleCategory.ts` — mapped from `productType`; currently coarse (uniform vs. equipment) and **flagged in that file's own comment** to be refined against Google's taxonomy browser once there's a real catalog to test against |

Inactive variants are excluded entirely; out-of-stock-but-active variants stay in the feed as `out_of_stock` (don't drop them — that loses the listing rather than just pausing it).

### Product Image Fields

`Product.images` (product-level) and `variant.images` (per colour) are the general gallery/PDP photos and **may have a studio or lifestyle background** — they're not usable everywhere. Two extra single-image fields on `Product` (`packages/database/src/models/product.ts`) exist for contexts that need something else:

- **`cardImage`** — the product's single card/thumbnail photo. It's a **normal full-bleed photo** (no transparent cut-outs, no composited card background — that pop-out approach and the `card_bg.png` layer were dropped): `PoppedCard` shows it `object-cover`, centre-cropped to a 594×470 (≈5:4) frame, so the product should sit in the middle. It's the only image allowed wherever the product renders as a card (listings, related products, kit builder, reel product chip), so card-rendering code should read `cardImage`, not `images`. Subcategory/category card images follow the same rule.
- **`competitorImage`** — a competitor's own product photo, not ours; feeds the "before" side of `BeforeAfterSlider` (`apps/web/app/components/BeforeAfterSlider/`), currently wired with dummy placeholders in `SizeGuide.tsx` pending real product data.

Both are product-level (not per-colour) — matches how `PoppedCard` and `BeforeAfterSlider` currently take a single static image regardless of colour selection. Optional in the schema/Zod validation; admin's `ProductForm` exposes them via the single-image `ImageUpload` component (not `MultiImageUpload`, which is for the array fields). Bulk upload (`productBulk.schema.ts` / `.controller.ts`) carries them as two more columns, filled in once on a product's first row like `images`/`description`/`tags`.

**MRP** — optional `variant.mrp` (per size, like `basePrice`; admin form column + `mrp` bulk-upload column). Validated `mrp >= basePrice`. When it's above the selling price the PDP, related/kit cards and search show it struck through with a discount %; blank means no strike-through. The Google Shopping feed sends it as `g:price` with `basePrice` as `g:sale_price` (see feed table above).

### Product Page (storefront)

`/products/{slug}` and `/products/{slug}/{colorSlug}` are **API-backed**: `apps/web/app/lib/pdp/` fetches the product (+ colors, reviews with rating histogram, related and kit items in parallel) from the API and `adapter.ts` maps it onto the `PdpProduct` view-model that `components/ProductPage/ProductPageClient.tsx` renders. Fetches use Next's fetch cache (product 60s, reviews 5m, colors 1h, related 10m; tags `product:{slug}`, `products`, `colors`, `reviews:{slug}` for on-demand `revalidateTag`). `?size=` is applied client-side after mount so the page stays cacheable.

The old hard-coded page is kept temporarily at `/sample-product/karate-guards` (noindex; `lib/dummyProduct.ts`) — delete it, and the `DummyProduct` alias, once the Figma-final page is signed off. Known gaps in the dynamic page: FAQs are store-wide defaults (no FAQ model), review "talked about" tags and down-votes aren't collected, helpful votes are local-only (not sent to `POST /reviews/:id/helpful`), region pricing isn't applied (base price is what's cached and rendered).

**Product cards elsewhere** (listings, search, wishlist): "Add to Cart" calls `useQuickAdd()` (`components/QuickAdd/`), a colour + size dialog that loads live variants; hearts are `WishlistHeart` over `lib/wishlistStore.tsx` (ids from `GET /api/users/me/wishlist/ids`). Both need the product `id`, so placeholder products show neither.

**Recently viewed**: the product page records slugs on the device (`lib/recentlyViewed.ts`, localStorage, never sent to the account); `components/RecentlyViewed/` fetches them fresh with `GET /api/products?slugs=a,b` for the product page row and the homepage's "Continue Where You Left Off".

**Sitemap** (`app/sitemap.ts`): real API content only, built on request, and it errors when the API is down so crawlers keep their last copy. Add new public pages to `STATIC_PATHS`. `robots.ts` blocks `/search` (endless URLs, each can cost an OpenAI call).

**Reviews**: customers write them at `/products/{slug}/review[?order=]` (`components/WriteReview/WriteReviewForm.tsx`, noindex; linked from the PDP's "Write a Review" and from account → order → "Leave a Rating"). The page first calls `GET /api/reviews/eligibility?product=[&order=]` (newest delivered, not-yet-reviewed order containing the product) and only then shows the form: rating, text, up to 6 photos/videos (uploaded straight to S3 via `/uploads/presign`, purpose `review`), title and public name (`Review.displayName`, shown instead of the account name). Reviews land `pending` and appear after admin approval. `GET /api/reviews` also returns `mediaReviews` (newest 12 approved reviews with media, page 1 only) for the PDP photo strip, which opens a lightbox (`CustomerReviews/ReviewMediaLightbox.tsx`). Admin → Reviews can publish reviews collected off-site ("Publish a review", `POST /api/admin/reviews`, published = `approved` by default, photos and videos), and edit or delete any review (`PATCH|DELETE /api/admin/reviews/:id`; editing a customer's review changes its public name, not the account). The admin UI calls `approved` "Published"; every moderation change recomputes `Product.avgRating`/`reviewCount`.

## Dummy Data Tracker

Every hard-coded / placeholder / stubbed piece of storefront data is listed in `DUMMY_DATA.md` (repo root), with its real source. **Add a row whenever you introduce dummy data and remove it when you wire the real thing.** Storefront data is **dynamic with a dummy fallback**: every section fetches its real source (`apps/web/app/lib/catalog.ts`, `lib/homepage.ts`, …) and falls back to placeholders from `lib/fallbacks.ts` only when the API is down or has nothing yet — follow that pattern for new sections rather than hard-coding. Admin-editable site content without its own model (trending searches, store FAQs, app-store links, "Beyond the Medal" CTA) lives on the `HomepageSettings` singleton.

## Payment Gateway (ICICI Bank PG)

Switched from the originally-planned Razorpay to **ICICI Bank's own Payment Gateway** — client onboarded directly with ICICI (UAT credentials on file, not in this repo — see `apps/api/.env`, gitignored). Integration built against ICICI's Interface Specification doc; test it against their UAT sandbox before assuming anything below still matches their live behavior if the bank revises the spec.

**Flow: Standard/redirect (`payType: "0"`), not Direct/Seamless (`payType: "1"`).** Seamless mode means collecting raw card PAN/CVV on our own server, which pulls this codebase into PCI-DSS SAQ scope — not something to take on without the client explicitly signing off on that compliance burden. Standard mode redirects the browser to ICICI's own hosted page for card/NB/UPI/OTP entry; we never see the card number.

```
POST /api/orders                    → creates the Order (stock reserved), calls ICICI initiateSale
                                       server-to-server, returns {order, redirectURI, tranCtx}
  (frontend navigates the browser to `${redirectURI}?tranCtx=${tranCtx}`)
POST /api/orders/payment-return     → ICICI's browser-redirect callback (form-urlencoded), verifies
                                       secureHash, updates the order, 303s back to the storefront
POST /api/orders/payment-advice     → ICICI's async server-to-server callback (same verification,
                                       for when the browser-redirect leg is missed/delayed), 200s back
GET  /api/orders/:id/check-status   → manual reconciliation via ICICI's STATUS command, for orders
                                       stuck pending with no return/advice ever received
POST /api/orders/:id/retry-payment  → re-initiates payment on a "failed" order without re-shopping;
                                       re-reserves stock/points, calls initiateSale with a fresh merchantTxnNo

GET   /api/admin/orders             → admin/superadmin: list all orders, filter by status/payment/search
GET   /api/admin/orders/:id         → admin: any order, not just the caller's own
PATCH /api/admin/orders/:id         → admin: tracking info + status transitions (server-enforced state
                                       machine — see ALLOWED_STATUS_TRANSITIONS in order.controller.ts),
                                       and cancelling (see "Cancellation" below)
```

**secureHash (Hash Calc V1)** — `apps/api/src/services/iciciPg.ts`: sort all non-empty request-body keys ascending, concatenate their values with no separator, HMAC-SHA256 with the shared secret, hex, lowercase. Verified correct by a live call against ICICI's UAT `initiateSale` (got back `R1000`, not a hash-mismatch rejection). **Every** field present in an inbound callback must go into the hash check, not just the documented ones — the spec is explicit that only null/empty values may be skipped, so `verifyInboundHash` hashes the body as received rather than a fixed field list.

**Stock is reserved at order-creation, not at payment-success** — decremented inside a Mongo transaction with a `$gte` guard in the update filter (`variants.stock >= quantity`), so two concurrent orders racing for the last unit can't both succeed; the loser gets a clean 400, not a negative-stock bug. Confirmed live with an actual concurrent-request test. Restored automatically if the payment later comes back failed, or the team cancels the order before it ships.

**Cancellation is admin-only, with no gateway refund** (client decision, Dec 2026). Customers can't cancel (no route, no button). The team can cancel from any status except `cancelled` (`cancelOrder` in `order.controller.ts`): stock and redeemed points come back only if the order hadn't shipped, earned points are always reversed. A paid order gets `payment.status: "refunded"` and is shown as **"Cancelled & Refunded"**. The money goes back outside the website; `refundOrVoid` in `iciciPg.ts` is kept but not called. There are no `refund_initiated`/`refunded` order statuses. A payment that succeeds after the team cancelled the order doesn't revive it: `applyGatewayResult` records it as `refunded` with a history note.

**Idempotency**: `payment-return` and `payment-advice` can both fire for the same attempt (or `payment-return` can be replayed). `applyGatewayResult` no-ops once `payment.status` is already `"paid"` — confirmed by literally replaying a successful callback and checking nothing double-applied (coupon `usedCount` included).

**`orderNumber`** is the permanent customer-facing identifier: `{origin}-{YYMMDD IST}-{daily seq}`, e.g. `BOM-261029-0042` (`apps/api/src/utils/orderNumber.ts`; origin hard-coded to `BOM` for now, sequence from the `Counter` model, resets each IST day). **`payment.merchantTxnNo`** is the value sent to ICICI for the *current* attempt (alphanumeric, ≤20): the order number minus hyphens on the first attempt (`BOM2610290042`), then `+ P + 6 base-36 chars` for a retry — regenerated per call (a STATUS query instead sends the attempt's own `merchantTxnNo` as both `merchantTxnNo` and `originalTxnNo`, per spec §12.1) since ICICI requires a unique value, but still traceable to the order in ICICI's dashboard.

**Storefront side** (`apps/web/app/lib/checkout/placeOrder.ts`): the bag lives in localStorage, so "Place Order" first mirrors it into the server `Cart` (clear, then re-add each line — logged-in by token, guests by a persistent `X-Guest-Id`), then calls `POST /api/orders` and navigates to ICICI. Cart lines therefore need `productId` (set from the PDP). The local bag is only cleared on the return page (`/orders/{orderNumber}?status=success`), so a failed payment keeps it; `/checkout/failed` handles the unverifiable-return case.

**Coupons** (client confirmed they stay, Dec 2026): the cart's discount box uses `useCoupon` (`apps/web/app/lib/coupon.ts`), which keeps only the code (localStorage `gokaido:coupon`) and prices it with `POST /api/cart/coupon/quote` `{code, items}` (stateless) whenever the bag or login changes. Placing the order applies the code to the rebuilt server cart, and `createOrder` runs `validateCoupon` once more. The per-customer limit counts **paid** orders only, so an abandoned payment doesn't use up a code; a coupon can't bring an order below ₹1 (ICICI can't take ₹0).

**Not yet built**: invoice generation. Deliberately deferred, tracked in `TASKS.md`.

## Product Search (hybrid keyword + semantic)

`GET /api/products?search=…` (same endpoint/response as listings, plus a `search` block) — `apps/api/src/services/productSearch.ts`. Chosen for **lowest running cost**:

- **Keyword**: Atlas Search index `product_text` (typo-tolerant, autocomplete-ready on `name`); falls back to the `$text` index if it's missing. Created/updated by `pnpm --filter @gokaido/api search:indexes`.
- **Semantic**: one OpenAI `text-embedding-3-small` vector per product (512 dims, not per SKU) on `Product.embedding` (`select: false` — **aggregations ignore that, so any `Product.aggregate` returning whole docs must `$project` it out**). Similarity is computed **in-process** (brute-force cosine over a 5-min cached copy), *not* Atlas `$vectorSearch`: the Atlas cluster is a free tier capped at 3 search indexes and is **shared with the Chandra project**, which uses 2 — `product_text` has the last slot. Switch to `$vectorSearch` only with a dedicated/paid cluster or a catalogue in the many thousands.
- **Merge**: reciprocal rank fusion in app code (cluster is Mongo 8.0, `$rankFusion` needs 8.1+). Vector matches below cosine 0.36 are dropped (`MIN_COSINE_SIMILARITY` — a starting guess, tune on the real catalogue).
- **AI query parsing**: only for queries with ≥4 words, a digit, or non-Latin script (Hindi/Marathi/Tamil) — `gpt-4.1-nano` with structured output extracts hard filters (sport/category/subcategory/type/colour/size/price) + an English `semanticQuery`. Explicit UI filters override inferred ones; if inferred filters leave zero results they're dropped (`search.relaxed: true`). Parses and query embeddings are cached in memory 24h; searches are rate-limited 30/min/IP.
- **Autocomplete**: `GET /api/products/suggest?q=` (≥2 chars) — Atlas Search `autocomplete` on `name` (fuzzy), keyword-only so it never costs an OpenAI call; 120/min/IP, 60s browser cache. Storefront `SearchModal` calls it debounced 200ms.
- **Storefront** (`/search`): shows the API's inferred filters as "Showing: Red · Under ₹500" with a "Search without filters" link (`?ai=0` → API `interpret=false`), and a "closest products" notice when `search.relaxed`.
- **Embeddings stay fresh** automatically: product create/update/bulk upload re-embed (awaited, never fails the save; skipped when the text hash is unchanged). `pnpm --filter @gokaido/api search:backfill` catches up anything missed — run it after changing the embedding model.

## Blog

Storefront `/blogs` (listing laid out per the design: featured + 3 highlights + "Latest" rows, 19 per page) and `/blogs/{slug}`, linked from the footer. Data from `GET /api/blog-posts` / `/:slug` (published and `publishedAt <= now` only, `?lang=` picks the language with English fallback), cached 5 min (tag `blog-posts`), dummy fallback per `DUMMY_DATA.md`.

Admin → **Blog** (`apps/admin/app/(dashboard)/blog`, `components/BlogPostForm.tsx`): per-language tabs (EN required, HI/MR/TA optional and fall back to EN), slug, cover image, SEO meta, tags, sport, draft / publish / schedule (future `publishedAt`). Admin API: `GET /api/blog-posts/admin[/:id]`, `POST /api/blog-posts`, `PATCH|DELETE /api/blog-posts/:id`.

**Body is HTML**, edited in `components/BlogEditor/` (Tiptap 3): visual mode (headings, font family/size/weight/line-height, colours, alignment, lists, quotes, links, S3 image upload with resize + left/centre/right/full alignment, YouTube, tables) and an **HTML mode** (raw source + sandboxed live preview) for free-form layouts with inline styles. Posts containing markup the visual editor can't hold (divs/sections/figures) open in HTML mode, since switching them to visual would drop it. Fonts are referenced as `var(--font-montserrat)` / `var(--font-roboto)` because next/font hashes family names; admin loads both fonts under the same variables.

**The API sanitizes every body on save** (`apps/api/src/utils/sanitizeBlogHtml.ts`, `sanitize-html`): no scripts/`<style>`/event handlers/`javascript:`, inline CSS restricted to a property allowlist without `url()` or `position`, iframes only from YouTube/Vimeo. The storefront renders the stored HTML as-is inside `.blog-content`, so that sanitizer is the XSS boundary — widen it deliberately. `.blog-content` styles exist twice and must stay in sync: `apps/web/app/globals.css` and `apps/admin/components/BlogEditor/blogContentCss.ts`.

## Events page

Storefront `/events` (`apps/web/app/events/EventsScroller.tsx`) is a pinned scroll section after huyml.co, with both layouts measured off its page and a 60fps screencast of it. GSAP ScrollTrigger pins it for ~0.9 viewport heights per event, but the visuals don't follow the scroll: a small scroll (`M_COMMIT`) in the direction of travel commits one step, and one progress value tweens there (0.75s, `cubic-bezier(0.4, 0.05, 0.4, 1)`, fitted to huyml's frames) while the directional snap brings the scroll along. That value drives the photos, the right-hand list, the counter and the meta, written straight to the DOM (React only re-renders when the nearest event changes, at the tween's midpoint, where text/meta/counter swap and sharpen out of a blur). Desktop: photos on a keyframed diagonal track (`D_TRACK` — coming events stacked bottom-left under the 180px counter, which uses `mix-blend-difference`; past ones off to the top-right, folding (a flat `scaleX`, not a real `rotateY`) into thin strips that fan up into the corner), two-column meta at 41.5vh, list centred at 80vw, pager at the right edge. Phones: big counter, one photo, previous one off the top-right corner and the next peeking from the bottom-left (`mobileCardStyle`). The page's `<main>` is pulled up under the sticky navbar (`-mt-(--navbar-h)`) so the one-screen section fits before the pin engages. Any photo (or event name) opens that event's page; `/events#{slug}` opens the scroller at that event (used by the detail page's "← All events").

`/events/{slug}` (`events/[slug]/`) is the event's own page, after huyml.co's project pages: sticky details on the left, every photo uncropped in one column, a minimap on the right (`EventGallery.tsx` — a uniformly scaled copy of the column, so the "you are here" frame is the viewport × the same factor; it shrinks to fit ≤70vh), the name in oversized type over the first screen, and "Next event" (wraps around) at the end.

Data: `GET /api/events` (active only, `sortOrder` asc) → `lib/events.ts` (5 min cache, tag `events`). Both pages go through `loadEvents()`, so the dummy fallback (`DUMMY_DATA.md`) applies to the list and the detail pages together. Admin → **Events** (`apps/admin/app/(dashboard)/events`, `components/EventForm.tsx`): name, URL slug (generated from name + year when empty, `-2`/`-3` on clashes, kept when the name is edited), year, event type, about, dates (free text), place, sport, recognition, hosted by, event link ("Visit event site"), photos (`event` upload purpose, up to 40; first = cover, next two fan out behind it on `/events`, reordered with ←), display order, visibility. API admin routes: `GET /api/events/admin`, `POST /api/events`, `PATCH|DELETE /api/events/:id`.

## Legal pages & cookie consent

`/privacy-policy`, `/terms-of-service`, `/cookie-policy` (shared layout `components/LegalPage/`) are the website-only versions of the client's lawyer-drafted Privacy Policy / T&C (22-06-2026, written for website + app). Company and contact details live in `apps/web/app/lib/legal.ts`; values still `null` render "To be updated" (tracked in `DUMMY_DATA.md`). Keep the policies true to what the site does: if you add a third party that gets personal data, or a new localStorage/sessionStorage key or cookie, update the matching section or table.

**Cookie consent banner** (`components/CookieConsent/`, mounted in the root layout): first visit shows Accept all / Reject all / Manage preferences (analytics, marketing). Footer "Cookie Settings" reopens it. The choice is in localStorage `gokaido:cookie-consent` (`lib/cookieConsent.ts`). No optional tags are installed yet. **Any analytics/marketing script (GA4, GTM, Meta Pixel…) must load only through `whenConsented("analytics" | "marketing", load)`**. When you add one, list it in the cookie policy and bump `CONSENT_VERSION` so everyone is asked again.

## Security

API (`apps/api/src/middleware/security.ts`, wired in `index.ts`):
- **helmet** with a `default-src 'none'` CSP (the API only returns JSON/XML), HSTS, CORP `cross-origin`.
- **Origin check** on POST/PUT/PATCH/DELETE: a browser `Origin` not in `CORS_ORIGINS` gets 403. No Origin (server-to-server) passes. ICICI's `payment-return`/`payment-advice` are exempt (secureHash verifies them). Meta's WhatsApp webhook sends no Origin. Auth is a Bearer header, never a cookie, so this is defence in depth, not the only CSRF guard. Keep it that way: moving tokens to cookies would need real CSRF tokens.
- **`sanitizeMongoKeys`** strips `$`-prefixed / dotted / `__proto__` keys from `req.body` and `req.query` before any route. Still validate with Zod. This is the backstop. It runs before route-level body parsers, so ICICI's urlencoded callbacks are untouched (their hash covers the body as received).
- **`express-async-errors`** + `errorHandler`: a throw in an async controller becomes a JSON 500 (no stack to the client) instead of an unhandled rejection that crashes Node 22. Malformed JSON → 400, body > 1 MB → 413, unknown `/api/*` → 404.
- **Rate limits** (`middleware/rate-limit.ts`, per IP unless noted): every write 300 / 5 min (reads aren't counted: the storefront's server-side fetches share one IP); OTP send 3 / 10 min per phone **and** 10 / hour per IP (SMS costs money); OTP verify 5 / 15 min per phone; admin login 5 / 15 min per email; register + refresh 30 / 15 min; failed coupon attempts 15 / 10 min; orders + retry-payment 20 / 10 min; reviews 20 / hour; upload presign 200 / 10 min; enquiries 5 / hour; search 30 / min; suggest 120 / min.

Storefront/admin (`next.config.ts`): `frame-ancestors`, `object-src 'none'`, `base-uri`, `form-action 'self'` CSP, nosniff, Referrer-Policy, Permissions-Policy, HSTS in production, admin also `X-Robots-Tag: noindex`. There's **no `script-src` CSP**, on purpose: Next needs per-request nonces for that, which would make every page dynamic and lose the fetch cache. The XSS boundaries are React's escaping, `sanitizeBlogHtml.ts` for blog bodies, and `lib/jsonLd.ts#jsonLdHtml` for every `application/ld+json` script. Never `JSON.stringify` straight into one, since a `</script>` in a product name would break out.

## Notifications (MSG91 + Meta WhatsApp)

SMS and email go through **MSG91**; WhatsApp goes **directly to Meta's Cloud API** (`services/whatsapp.ts`, decided Dec 2026). MSG91 replaced Twilio for OTP and Resend for email, with one `MSG91_AUTH_KEY`. With the key unset, sends are logged to the console instead (local dev).

- **OTP**: `services/msg91.ts#sendOtp`. We still generate, hash and verify the OTP ourselves (`auth.controller.ts`); MSG91 only delivers the code we pass in, as a Flow SMS against the `otp-verification` DLT template (`MSG91_OTP_TEMPLATE_ID`, sender `GOKSPD`), whose text uses `##var##` for the code — not `/v5/otp`, which only fills `##OTP##`. We never call MSG91's verify.
- **Order updates**: `services/notifications.ts#notifyOrder(order, event)` is fire-and-forget (never fails the request) and is called from `order.controller.ts` whenever an order reaches `confirmed`, `shipped`, `delivered` or `cancelled`. That happens on the payment callback or an admin status change. There is no refund message (refunds happen outside the website). WhatsApp goes first and SMS only if WhatsApp wasn't sent (no template, opted out, or Meta refused the send). Email always goes. A channel is used only when its template is configured (`WHATSAPP_TEMPLATE_{EVENT}` / `MSG91_{SMS|EMAIL}_{EVENT}` env). It respects `User.notifications` opt-outs (guests get everything), and logs each attempt to `Notification` as `sent`/`failed`.
- **Templates live in the MSG91 dashboard** (DLT for SMS, email) **and Meta's WhatsApp Manager**. Their variables must match `EVENT_VARIABLES` in `notifications.ts`: positional for WhatsApp (`{{1}}`…) and SMS (`##var1##`…), named for email (`{{orderNumber}}`…). The delivered message carries `pointsEarned` (`order.rewardPointsEarned`, "0" for guests). WhatsApp templates are sent in `en` only for now. Hindi/Marathi/Tamil templates would each need separate Meta approval.
- **Not built yet**: registration email (registration doesn't collect an email), invoice email (no invoices yet).
- **WhatsApp webhook** (`/api/webhooks/whatsapp`, `whatsappWebhook.controller.ts`): the GET is Meta's one-off verification (reads the raw URL, because `sanitizeMongoKeys` strips dotted `hub.*` keys); POSTs are checked with `X-Hub-Signature-256` over the raw body and exempt from the write limiter. A `failed` status is matched by `Notification.externalId`, marks it failed and sends the order SMS instead. "Stop reminders" / STOP turns off `User.marketing.whatsapp`. Any other message gets one auto-reply a day with the support number, only if `WHATSAPP_SUPPORT_NUMBER` is set (off for now: the live number was already connected to another system).
- **Abandoned-bag reminder** (`services/cartReminders.ts`, in-process sweep every 10 min, non-Vercel only): one WhatsApp, 1h after a logged-in customer last changed their bag, 09:00–21:00 IST, at most one per 3 days, never for bags older than 24h. Needs `User.marketing.whatsapp` (**express opt-in, off by default**; signup checkbox or account → Settings; separate from `User.notifications`, which covers order updates) and `WHATSAPP_TEMPLATE_ABANDONED_CART` (`{{1}}` first name, `{{2}}` items). Each bag is claimed atomically, so several instances are safe.
- **Server copy of the bag** (`apps/web/app/lib/cartSync.tsx` → `PUT /api/cart`, logged-in only): localStorage is still what the site works from. `/cart` with an empty local bag restores the copy (`GET /api/cart/saved`), so the reminder link works on another device. A customer's server cart is now emptied when payment **succeeds** (`clearPaidCart`), not at order creation, so unpaid orders are reminded about too. `Cart.itemsChangedAt` moves only when the contents change.

## Admin Portal Operations

- **Dashboard** (`GET /api/admin/dashboard`, `apps/api/src/controllers/adminDashboard.controller.ts`): "needs attention" counts (orders to ship = `confirmed`, payments stuck `placed`/`pending` > 1h, pending reviews, new franchise enquiries), paid revenue today / 7d / 30d by `payment.paidAt` on IST day boundaries, orders by status, top sellers (30d), low-stock active variants (≤ `LOW_STOCK_THRESHOLD` = 5), recent orders. `GET /api/admin/dashboard/attention` is the cheap subset behind the sidebar badges, refetched on each navigation.
- **Excel exports**: `GET /api/admin/{orders|franchise-enquiries|customers}/export` take the same filters as their list endpoints (minus pagination) and stream an `.xlsx` via `utils/excel.ts`. Orders export has two sheets (Orders + Items). Capped at `EXPORT_ROW_LIMIT` (10k) rows; dates are written as IST wall-clock time. Admin's `ExportButton` passes the page's current filter query string, so the download always matches what's on screen.
- **Date filters** (`from`/`to`, `YYYY-MM-DD`) on admin orders, enquiries and customers are whole IST calendar days (`istDateRange`).
- **Customers** (`GET /api/admin/customers`): list of `role: "customer"` users with paid-order count, spend and last order, computed only for the ids on the current page. Each opens `/customers/{id}` (`GET /api/admin/customers/:id` + `/:id/reward-transactions`): points summary, tier, full points history, and the manual points adjustment (see Reward Points).

## Reward Points

**Retail-only programme, confirmed by the client** in the "Gokaido Rewards Programme" Google Doc (Nov 2026). The app runs the same rules, but the website's balance and tier are separate and not synced. Rules are in `apps/api/src/utils/rewardPoints.ts` and the ledger is in `apps/api/src/services/rewards.ts`.

- **Tier** comes from eligible purchases over the trailing 365 days: **Prime** ≤ ₹50,000 earns 50 pts per ₹1,000; **Elite** ₹50,001–2,00,000 earns 75; **Gold** above ₹2,00,000 earns 100. Earning is pro-rata (₹900 at Prime earns 45). "Eligible" means `subtotal − couponDiscount` of paid orders that aren't cancelled. An order earns at the tier held *before* it. Computed on demand, never stored on `User`.
- **Batches**: every credit (`earned_order`, `referral_bonus`, opening-balance `admin_adjustment`) is a `RewardTransaction` with `status` / `remaining` / `expiresAt`, and expires **1 year after the purchase**. Statuses: `pending` → `available` → `spent` / `expired` / `void`. **Invariant: `User.rewardPoints` = Σ `remaining` of the user's `available` batches.** Every write that touches one touches the other in the same Mongo transaction.
- **Pending until shipped**: points are credited as `pending` on payment success (`creditOrderPoints`) and only become spendable when an admin moves the order to shipped or delivered (`releaseOrderPoints`). This closes the "earn → spend on a gift → cancel the first order" loophole. Customers can't cancel at all; if the team cancels after shipping, `reverseOrderPoints` claws back what's left.
- **Redeem = gifts only**: points never come off the bill and never become cash. 1 point = ₹1 of gift value, so a gift costs `ceil(variant.basePrice)` points. A gift is a normal product with `Product.gift.enabled`, using the same SKUs and stock. Set it in admin's `ProductForm` or with the bulk upload's `isGift` / `giftMinTier` columns (on the product's first row). `POST /api/orders` takes `gifts: [{productId, variantSku}]` (max 5, distinct) and adds them as ₹0 lines (`isGift`, `pointsCost`). At least one paid item is required. `gift.minTier` exists for future tier-exclusive gifts; it defaults to `prime` (everyone) and is enforced server-side. Catalogue: public `GET /api/rewards/gifts`.
- **Spend** is FIFO by `expiresAt`, inside the stock-reservation transaction, with the `$gte`-guarded balance update. The redemption stores its `allocations`, so `restoreRedeemedPoints` (payment failed or order cancelled) puts the points back into the same batches with the same expiry. Race-tested: two concurrent full-balance spends, only one succeeds.
- **Cancel** (`reverseOrderPoints`, via admin `cancelOrder`): a pending batch becomes `void`. For a released batch, whatever remains is clawed back; points already spent on a gift stay spent. There are no returns (client policy).
- **Referral**: 20 pts to the referrer when the referee pays for an order with eligible value **above ₹2,000**. Nothing goes to the referee and nothing is awarded at signup. `Referral.status` moves pending → qualified (order paid) → completed (order shipped). Cancelling the qualifying order sends it back to pending.
- **Expiry** runs lazily before any balance read or spend (`expireDuePoints({userId})`) and in an hourly in-process sweep (`startRewardExpirySweep`, started in `index.ts`, non-Vercel only). Both are idempotent, so running several API instances is safe.
- **Admin adjustment**: `POST /api/admin/customers/:id/reward-adjustments` `{points, reason}` (`adjustPoints`, admin/superadmin). A positive amount is a new `admin_adjustment` batch, available at once, expiring `POINTS_VALIDITY_DAYS` from today. A negative one draws soonest-expiring first, like a gift redemption (stores `allocations`), and can't go below the available balance (pending points can't be deducted). `reason` is the description the customer sees; `adjustedBy` records the admin. Tier is unaffected.
- **Customer UI**: account → Rewards tab (`components/Account/RewardsTab.tsx`) and the checkout review step's gift picker (`components/Checkout/GiftPicker.tsx`), and account → Refer & Earn (`components/Account/ReferTab.tsx`): code, a `/account?ref={code}` sign-up link that pre-fills the code, share buttons, and referred friends (shown as first name + last initial, `GET /api/users/me/referrals`). Neither has a Figma frame yet. API: `GET /api/users/me/rewards`, `GET /api/users/me/reward-transactions`.
- **Migration**: `pnpm --filter @gokaido/api rewards:migrate [-- --apply]` turns balances from the old model (no batches behind them) into an opening-balance batch. Run it once per environment.
- **Open, not settled by the doc**: GST invoice treatment of the ₹0 gift line (invoices aren't built yet).

## Phase 1 — Go Live (Must Have)

### Features to Build
1. **UI/UX & Branding** — glove-shaped custom cursor, splash/intro animation, interactive mascot, smooth page transitions, mobile-first
2. **Customer Journey** — guest browsing, max 3 clicks to purchase, persistent cart (localStorage/cookie), recently viewed, wishlist, "continue where you left off"
3. **Homepage** — hero banner, featured categories, new arrivals/bestsellers, about section, gallery, testimonials, floating WhatsApp button
4. **Product Pages** — SEO URLs (`/products/karate-gi-red`), image gallery + zoom, size/colour selector, region-based pricing (auto-detect by state), reviews/ratings, JSON-LD structured data, WhatsApp share button
5. **Search & Discovery** — full-text search with suggestions, filters (category, subcategory, size, colour, price, sport), sort options, AI natural language search
6. **Cart & Checkout** — one-page checkout, progress indicator, reward gift redemption (points → free gift, not a discount), promo/coupon codes, multiple saved addresses, ICICI Bank PG payment, invoice download, success sound on payment return
7. **User Account** — OTP login (SMS), registration, My Orders (track; cancelling is admin-only), My Addresses, Reward Points dashboard, Refer & Earn, Edit Profile, language settings
8. **Product Reviews** — star ratings, written reviews, photo/video uploads, purchase-verified badge, helpful votes, admin moderation
9. **CRM & Notifications** — WhatsApp order updates, SMS OTP + order status, Email (registration, confirmation, invoice), abandoned cart recovery (WhatsApp after 1hr)
10. **Multilingual** — EN/HI/MR/TA, hreflang tags, language switcher in header, SEO-friendly language URLs
11. **Super Admin Panel** — review moderation, coupon management, CRM campaigns, blog/content management, Google Shopping feed export, popup/banner management, flash sale timers
12. **Performance & Security** — Core Web Vitals pass (<3s load), image compression + lazy loading, SSL, CSRF/XSS protection, GDPR cookie consent banner

## Phase 2 — Post Launch

1. **Marketing** — SEO (sitemap.xml, robots.txt, meta per page), Google Shopping Feed, Open Graph + Twitter Cards, Referral program with UTM, flash sale banners, blog section, GA4 e-commerce events, Meta Pixel, Google Tag Manager, exit intent popup
2. **AI / WhatsApp Assistant** — WhatsApp chatbot for product queries / order status / size guide, product recommendation engine ("You might also like"), size assistant (height/weight → suggested size)

## Exclusions

- Domain, server, hosting costs (client's responsibility)
- AI/LLM API costs
- External service fees (MSG91, WhatsApp Business API, Meta API)
- All website content: text, images, videos, assets (client provides)
- Dojo creation feature (IKEA-style room builder)

## Running Locally

```bash
pnpm install          # install all deps
pnpm dev              # run web + api concurrently via turbo
pnpm build            # build all packages
pnpm --filter @gokaido/api dev      # api only
pnpm --filter @gokaido/web dev      # web only
```

## Environment Variables

API needs:
- `PORT` — defaults to 3001
- `MONGODB_URI` — MongoDB connection string
- `CORS_ORIGINS` — comma-separated browser origins allowed to call the API (storefront + admin)
- `SITE_URL` — public storefront base URL, used to build absolute links/images in the Google Shopping feed and to redirect the browser back to after payment
- `API_PUBLIC_URL` — this API's own publicly reachable base URL; ICICI redirects the customer's browser to `${API_PUBLIC_URL}/api/orders/payment-return` after payment. Must be a real public URL in UAT/prod (tunnel it, e.g. ngrok, for local testing)
- `ICICI_PG_BASE_URL`, `ICICI_MERCHANT_ID`, `ICICI_AGGREGATOR_ID`, `ICICI_SECRET_KEY` — ICICI Payment Gateway credentials (see `apps/api/.env`, not committed)
- `MSG91_AUTH_KEY`, `MSG91_OTP_TEMPLATE_ID`, `MSG91_EMAIL_DOMAIN`, `MSG91_EMAIL_FROM`, `MSG91_EMAIL_FROM_NAME`, plus per-event `MSG91_{SMS|EMAIL}_{ORDER_*}` template IDs — see "Notifications" above
- `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_SUPPORT_NUMBER`, `WHATSAPP_TEMPLATE_LANGUAGE`, `WHATSAPP_TEMPLATE_{ORDER_*|ABANDONED_CART}`, `WHATSAPP_HEADER_{ORDER_*}` (fills a header variable, only for templates that have one) — Meta WhatsApp Cloud API; without the token, messages are only logged
- `OPENAI_API_KEY`, `OPENAI_EMBEDDING_MODEL` (default `text-embedding-3-small`), `OPENAI_QUERY_MODEL` (default `gpt-4.1-nano`) — product search (see "Product Search" above). Currently ChandraPO's key; get the client their own before launch
- `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_S3_BUCKET`

Web (`apps/web`) needs:
- `NEXT_PUBLIC_SITE_URL` — public storefront base URL; used for canonical/Open Graph `metadataBase` and absolute URLs in JSON-LD
- `API_URL` — server-side base URL of the API for product-page fetches (falls back to `NEXT_PUBLIC_API_URL`, then `http://localhost:3001`)

Admin (`apps/admin`) needs:
- `NEXT_PUBLIC_API_URL` — defaults to `http://localhost:3001`

## Data Models Needed (MongoDB)

- `User` — name, mobile (immutable), email, DOB, region, language, referralCode, rewardPoints
- `Product` — name, slug, sport, category, images, variants (size/colour/price), regionPricing, stock
- `Order` — user, items, status, address, payment (ICICI gateway fields — see "Payment Gateway" section above), invoice
- `Cart` — user or guestId, items, expiresAt
- `Address` — user, label, full address fields
- `Review` — product, user, rating, text, mediaUrls, verified, helpful votes, status (pending/approved/rejected)
- `Coupon` — code, type, value, expiry, usageLimit
- `RewardTransaction` — user, points, type, description, expiresAt
- `Referral` — referrer, referee, pointsAwarded
- `Notification` — user, channel, type, status, sentAt
- `CampaignBlast` — segment, channel, message, scheduledAt, status
- `BlogPost` — title, slug, content, language, metaTitle, metaDescription
- `FranchiseEnquiry` — name, email, phone, country, city (searchable dropdowns from GeoNames data, `apps/web/scripts/build-geo-data.mjs`; city also accepts typed text for unlisted towns; older enquiries have no country and a free-form "City / Country" in city), businessName, source, message, status (new/contacted/closed), adminNotes. Public `POST /api/franchise-enquiries` (the shared `EnquiryForm` on storefront `/become-a-distributor` and `/contact-us`, rate-limited 5/hour per IP). `form` (`franchise` | `contact`) records which page it came from; enquiries without it predate the split and count as franchise. Admin list/update/export at `/api/admin/franchise-enquiries?form=…` (defaults to franchise), shown in admin as two pages, "Franchise enquiries" and "Contact enquiries" (`components/EnquiriesList.tsx`), each with its own "new" badge
