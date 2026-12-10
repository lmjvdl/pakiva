# Project Phases — HomePlus

Status legend: [ ] todo, [~] in progress, [x] done. A phase closes only when its tests pass and both builds are green.

## Phase 0 — Foundation
- [x] Monorepo layout, CLAUDE.md, skills, git ignore, editorconfig
- [x] Brand: HomePlus / هوم‌پلاس — PNG logo, favicons, PWA icons, OG/Twitter images; palette driven by hue tokens in theme.css
- [x] Backend skeleton in the requested structure (apps/, config/settings split, celery_tasks/, Dockerfiles, entrypoint.sh, requirements)
- [x] Frontend skeleton (Next.js latest, TS strict, Tailwind v4 theme tokens, RTL, Vazirmatn font, env validation)
- [x] docker-compose (postgres, redis, backend, celery worker+beat, frontend, nginx), dev + prod

## Phase 1 — Core backend platform
- [x] apps/common (base models, pagination, response envelope with `message`, exception handler)
- [x] apps/accounts (custom user, OTP login by mobile via SMS, JWT, addresses, profile), superuser javad/1234 (seed command)
- [x] apps/rbac + apps/permissions (roles, codenames, per-app permissions), admin login restricted to superuser (API: POST /api/admin/auth/login/; the /admin/login page itself is built in Phase 7)
- [x] apps/utils (date_converter Jalali, helpers)

## Phase 2 — Catalog
- [x] Unlimited-depth category tree (icon, image, slug, SEO fields), Brand model (icon)
- [x] Product (no variants yet; brand FK, category FK, price, discount, cost price [admin only], insurance cost, stock, SEO), images, dynamic attributes/specs, variants
- [x] Product API: dynamic filtering on all attributes, search, ordering, pagination (django-filter + Postgres full-text/trigram)
- [x] Selectors for: discounted (amazing offers), best sellers, by brand and category (via product filters)

## Phase 3 — Storefront frontend
- [x] Layout: desktop right-side drawer with nested categories; mobile glass bottom bar (Home, Categories, Cart, Profile)
- [x] Home: hero slider (placeholder slides; admin-managed banners in Phase 7), category square cards, brand mini-slider, "شگفت‌انگیز" slider (20 + show-all), best sellers slider, (articles + tickets entry added in their own phases)
- [x] Category/brand browse, product list with filters/search/pagination (SSR), product detail (SSR, JSON-LD)
- [x] Toast system (backend-driven messages), dark/light theme switch

## Phase 4 — Cart, checkout, payments, shipping
- [x] Cart (server-side for logged-in users), insurance cost lines, totals
- [x] Shipping-cost provider interface (flat/weight table + generic JSON HTTP adapter; real Iran Post contract mapping pending credentials), order creation
- [x] Postex shipping provider (kind `postex`): live quote via `POST /api/v1/shipping/quotes` (courier/service/box configured per provider, key in `POSTEX_API_KEY`), city id mapping per carrier (`CarrierCity`, `manage.py sync_postex_cities`). Parcel registration after payment (Celery, retried with backoff; drop-off collection only, charges the shop's Postex wallet), tracking sync (webhook `POST /api/shipping/postex/webhook/` authenticated by `POSTEX_WEBHOOK_TOKEN` is only a trigger, status is always re-read from the API, plus a 30 min beat fallback). Checkout lists every active provider with its own quote and the customer picks one (a provider failing its quote is left out). Admin can print the Postex PDF label from the order page.
- [x] Payment gateway abstraction + admin-configurable gateways (Zarinpal etc.), callbacks, verification
- [x] SMS provider abstraction + admin-configurable providers, templates, logs
- [x] 43-2 guest cart flow (spec item was left empty; implemented: guest cart in localStorage priced via /api/cart/guest-preview/, merged on login)
- [x] Checkout shipping resilience: concurrent quotes, explained waiting state (slow hint after 4 s), clear retry when the carrier does not answer, and a pay-on-delivery fallback method (provider flag `pay_on_delivery`, order flag `shipping_pay_on_delivery`, no carrier fee charged, no Postex registration)

## Phase 5 — Tickets
- [x] Ticket/message/attachments, departments, priority, status workflow, SLA timestamps, assignment, notifications
- [x] User ticket UI + dashboard entry (done); admin handling UI (API done; screens in Phase 7)

## Phase 6 — Articles (SEO)
- [x] Article model; admin uploads a JSX/TSX file; the restricted-JSX subset is parsed and validated on the backend into a JSON tree (source is never executed), rendered by whitelisted frontend components
- [x] Article list/detail SSR, structured data

## Phase 7 — Admin panel (/admin, superuser only)
- [x] Shell UI (clean, fast), dashboard KPIs
- [x] CRUD: categories (tree editor), brands, attributes, products (cost price, discount, images, attributes), orders, users, tickets, articles (JSX editor), banners, payment/SMS/shipping settings, roles, departments (marketplace settings: Phase 8; general site settings not built yet)
- [x] Reports (charts + tables + export CSV; XLSX not built): sales, profit (by range/sub-range using cost price), products, categories, brands, customers, inventory, discounts, payments, tickets
- [x] Admin users section: stats list (orders, total spent, last purchase), filters/sort/search, summary cards, detail page (profile edit, activate/deactivate with self/superuser lock-out guard, recent orders, addresses)
- [x] Admin "Errors" section (apps/errorlog): failures of external services with time, affected user/order, request context and raw answer; Postex quote/register/status/label failures are logged; filter, review/resolve, delete

## Phase 8 — Marketplace integration (Torob, Snapp etc.)
- [x] Token-protected product feeds (JSON with Torob-style field names, XML RSS 2.0/Google Merchant, CSV) per marketplace; exact Torob/Snapp specs still to be verified against their official docs/seller panels
- [x] Admin settings: enable per marketplace, price unit/markup, stock and category rules, feed tokens (regenerate), feed/push logs (per-field mapping not built); UTM-tagged product URLs in feeds (order-level attribution not built); push webhook with HMAC signature and logs

## Phase 9 — SEO, security, performance hardening
- [x] Metadata API, sitemap, robots, canonical, hreflang fa-IR (+x-default), JSON-LD (Organization, WebSite, Product, Breadcrumb, Article, FAQ), product price meta tags. Not built: per-product generated OG images (Persian font for ImageResponse), sitemap splitting beyond 50k URLs
- [x] Security: CSP with per-request nonce (strict-dynamic), API CSP/Permissions-Policy/no-store on private endpoints, real-client-IP handling behind the proxy, admin login lockout (per IP+username), nginx auth rate limit, private ticket attachments (authenticated download, magic-byte checks). Not done: antivirus scan, HSTS/TLS config (template only), 2FA for admin
- [x] Admin edits invalidate storefront cache on demand; remaining: invalidation after backend-originated changes (orders/stock)
- [x] DB indexes on hot filters; trigram GIN indexes for search (PostgreSQL-only migration, NOT yet run on a real PostgreSQL); query-count regression tests; cached category tree
- [x] Backend test suite verified on real PostgreSQL 18 (migrations, trigram indexes, JSON tag filter). Docker Compose stack built and run (PostgreSQL 18, Redis, gunicorn, Celery worker+beat, Next.js standalone, nginx) and the 48-check smoke test passes against it. Not done: reduce baseline client JS (~230 KB gzip per page)

## Phase 10 — QA, docs, release
- [x] Full test suites (backend 171 + 1 PostgreSQL-only, frontend 48) and a live end-to-end smoke test (scripts/smoke_test.py, 48 checks)
- [x] Persian docs: README.md, docs/backend.md, frontend.md, admin-guide.md, deployment.md
- [x] Production builds of both projects without errors (next build standalone; Django check)

## Post-release additions
- [x] `geo` app: official Iranian divisions (Ministry of Interior list through 1404, via the open dataset sajaddp/list-of-cities-in-Iran v3.1.2: 31 provinces, 484 counties, 1481 real cities). Loaded by a data migration; `python manage.py load_geo` re-syncs by official `code`. Addresses and the shipping origin now use province/city foreign keys, validated to be consistent; the checkout form uses cascading selects (`/api/geo/provinces/`, `/api/geo/provinces/<id>/cities/`). External shipping requests carry `province_code`/`city_code` so carrier adapters (Post, Tipax) can map their own ids. The dataset repo is GPL-3.0 and GeoNames-free; keep attribution if redistributed.
- [x] `owners` app: product owners (admin CRUD under catalog), required on every product, snapshotted on order lines (`owner_name`), new report "فروش و سود به تفکیک مالک" (`/api/admin/reports/owners/`). Existing products were assigned to a default owner "فروشگاه".
- [x] Admin modals render in a portal and the `fade-up` animation no longer leaves a transform on `<main>` (it trapped `position: fixed` dialogs).
- [x] Product colors: shared `Color` palette (24 main colors seeded by a data migration, admin CRUD) and per-product `ProductVariant` (color + own stock). `Product.stock` is always the sum of its variants when it has any (kept in sync by `catalog.services.variant`). Cart lines, guest cart (localStorage) and order items carry the variant; order lines snapshot `color_name`/`color_hex`; checkout locks and decrements the variant and product, cancellation/failed payment restock the same units (lines whose variant was later deleted are skipped). Storefront: color picker with per-color stock cap on the product page, swatches on cards, `?color=` filter on the products API. Not built: color facet in the filters panel, per-color price or images, color in marketplace feeds and inventory report rows.
- [x] PWA: web manifest (RTL/fa, standalone, maskable icon, 4 app shortcuts, share target to `/search`), service worker `public/sw.js` (precached `/offline` fallback, cache-first hashed assets, stale-while-revalidate images with size caps, network-first public pages with offline copy, private/auth/checkout/admin paths never cached, navigation preload), user-controlled update banner, install prompt (native on Chromium, instructions on iOS Safari, 14-day snooze), offline strip, theme-color per scheme, CSP `worker-src`/`manifest-src`, no-cache headers for `sw.js`. Registered in production only. Not built: web push (needs backend subscriptions + VAPID), background sync for the cart, real app screenshots in the manifest (a brand image is used). Note: `src/lib/pwa/theme-colors.ts` holds the only color literals outside theme.css (manifest/meta cannot read CSS variables).
- [x] Contact page `/contact` (SSR, ISR tag `contact`): new `contact` app (singleton page texts + `ContactChannel` list), public `GET /api/content/contact/`, admin `content/contact/` and `content/contact-channels/` (screen `/admin/contact`, permission `contact.page.manage`). 32 channel kinds with their own icon: Iranian (Eitaa, Rubika, Bale, Soroush Plus, iGap, Gap, Aparat), global messengers/socials and direct (phone, mobile, fax, SMS, e-mail, website); links are built and validated on the backend (no `javascript:` etc.). SEO: metadata, canonical/hreflang, breadcrumb + `ContactPage` JSON-LD (phones, address, geo, `sameAs`), sitemap entry, footer link. Each channel has an admin-written description and an action label; the page has a hero with one-tap call/mail buttons, grouped card sections and an office panel. Icons are simplified hand-drawn glyphs (no icon pack covers Iranian messengers); footer socials and the home support block still read env values, not these channels.
- [x] Contact page is fully admin-driven (nothing hard-coded): `ChannelGroup` (section title/description), `ChannelType` (name, group, uploaded logo, value type, link template with `{value}/{digits}/{number}`, action + button label) and `ContactChannel` (type + value + description). A data migration seeds the defaults (3 groups, 32 types with logos shipped in `apps/contact/default_logos/`). Admin screens: `/admin/contact`, `/admin/contact-types`, `/admin/contact-groups`; logos accept SVG/PNG/WebP up to 300 KB (scripted or remote-referencing SVG is rejected); types/groups in use cannot be deleted. iGap and Soroush Plus default logos are approximations, replace them from the panel.
- [x] Google Analytics 4 + Search Console: `NEXT_PUBLIC_GA_MEASUREMENT_ID` and `NEXT_PUBLIC_GSC_VERIFICATION` (public, both optional, baked in via `infra/public-build.env`). GA4 loads only in production, with the CSP nonce (`strict-dynamic`; GA hosts are added to the CSP only when an ID is set), manual `page_view` per client navigation, private areas (admin, login, profile, orders, tickets, payment, checkout) are never tracked, Google signals are off. E-commerce events carry Rial amounts labelled `USD` (the GA4 property currency; IRR is not selectable): `view_item`, `add_to_cart`, `begin_checkout`, `purchase` (once per order per browser session, only for paid orders). Search Console ownership is verified through the `google-site-verification` meta tag. Not built: cookie-consent banner, server-side (Measurement Protocol) purchase events, `search`/`select_item` events.
- [x] Customer engagement (five systems, all moderated by staff before they are public; `COMMUNITY_AUTO_APPROVE=false` by default, links/handles in user text are rejected, writes are throttled, public payloads never expose mobiles). New backend apps `reviews`, `qa`, `comments`, `surveys`, `feedback` (shared moderation base in `apps/common`), admin API under `/api/admin/community/`, one permission codename per app.
  - Product reviews: 1-5 stars, title/body, pros/cons, recommend, verified-purchase badge, helpful votes, edit/delete own (edit re-enters moderation), public store reply, rating summary + star distribution, `aggregateRating`/`Review` JSON-LD only when approved reviews exist. Product page sections `#reviews` / `#questions` with jump links and a rating line under the title.
  - Product Q&A: questions, community answers (buyer badge, helpful votes) and an official store answer (published immediately and publishes the question).
  - Article comments: one-level threads, staff replies, own pending comments visible to the author.
  - Surveys (`/surveys`, `/surveys/[slug]`, home highlight; one-question featured polls are answered in place): single/multiple/rating/text questions, one response per user, schedule, results visibility, custom thank-you text, admin builder, results with free text, CSV export.
  - Criticisms and suggestions (`/feedback`, guests allowed, honeypot): kind/topic/satisfaction, tracking code, sender sees status and the store's answer (SMS template `feedback_reply`), admin inbox with note/response/CSV.
  - Admin screens under the "تعامل با مشتریان" menu group; storefront cache tags `reviews`, `qa`, `comments`, `surveys`. Tests: backend 362 passing, frontend 210 passing, `next build` clean.
  - Not built: moderation counters on the admin dashboard, per-card star ratings in product listings, image uploads on reviews, SMS/e-mail notification on approval, anti-spam beyond throttle/link filter/honeypot.
- [x] Returns (`returns` app): admin-editable `ReturnPolicy` singleton (enabled, window days after delivery, shipping refund on store fault, terms, send-back instructions) and `ReturnReason` (title, fault store/customer, photo required; seeded by a data migration together with the five `return_*` SMS templates). Product flag `is_returnable` (snapshotted on `OrderItem` at checkout). Customer flow: order page shows eligibility + deadline, request form (lines, quantity, reason, note, up to 5 private evidence photos with magic-byte checks, IBAN validated with mod-97), list/detail with timeline, tracking code and refund account editable until refunded, cancel until received. Staff flow `requested -> approved -> received -> refunded` (or `rejected`/`cancelled`): inspection records accepted vs restocked units (restock via `MovementKind.RETURN` in the stock ledger), refund = (unit price + insurance) x accepted + optional shipping refund (only when the whole order returns for store-fault reasons) + signed adjustment with a note, capped at the order total across all refunds; manual bank transfer, the reference is recorded. Units stay reserved for a request while it is requested/approved/received/refunded, so a line cannot be over-returned. Reports: web order lines are counted net of `returned_quantity` (revenue) and `restocked_quantity` (cost, so damaged returns show as a loss); new report `/api/admin/reports/returns/`; live counters `pending_returns` and `returns_to_refund` (sidebar, dashboard, realtime toast). Storefront: `/return-policy` (SSR, sitemap, footer), `/returns`, `/returns/[number]`, `/orders/[number]/return`, return note on the product page and checkout, `MerchantReturnPolicy` in product JSON-LD. Admin: `/admin/returns`, `/admin/returns/[id]`, `/admin/settings/returns`, order page lists its returns. Not built: automatic gateway refunds (gateways have no refund API), courier pick-up booking for the return parcel, exchange (swap) flow, order-level cancellation by the customer before shipping, "returned" order status (the order stays delivered), per-category return windows.
