---
name: seo-ssr
description: SEO and rendering rules. Use for pages, metadata, feeds.
---
# SEO rules
- Brand queries: "هوم‌پلاس", "HomePlus", product names must rank: titles/descriptions include them; Organization + WebSite (SearchAction) JSON-LD on home.
- SSR/ISR for all indexable pages (home, category, brand, product, article). Client-only for cart/profile/admin.
- generateMetadata per page, canonical, OG/Twitter images, `app/sitemap.ts` (chunked), `robots.ts`, breadcrumbs JSON-LD, Product JSON-LD with offers/availability, Article JSON-LD.
- Clean slugs, pagination rel links, noindex for filtered/duplicate URLs, fast CWV (next/image, priority LCP, no layout shift).
- Marketplace feeds (Torob/Snapp) are served by the backend with token auth; fields follow each marketplace's spec.
