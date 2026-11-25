---
name: frontend-next
description: Frontend architecture and conventions (Next.js, TS strict, Tailwind v4). Use for any work under frontend/.
---
# Frontend rules
- Latest Next.js App Router, React, Node LTS, TypeScript `strict` + `noUncheckedIndexedAccess`, Tailwind v4 (CSS-first `@theme`). ESLint forbids `any` (`@typescript-eslint/no-explicit-any: error`).
- Structure (feature-sliced): `src/app` (routes only), `src/features/<feature>/{components,hooks,api,schemas,types}`, `src/components/{ui,layout}`, `src/lib` (api client, env, seo, format), `src/styles`, `src/types`.
- Server Components by default; `"use client"` only for interactivity. Data fetching on the server with caching/revalidation tags.
- API client is typed; responses validated with zod; toasts display `message` from the backend only (sonner, custom styled).
- Forms: react-hook-form + zodResolver. Constants/URLs in `.env` parsed by `src/lib/env.ts` (zod).
- Components small (<~80 lines), reusable, props typed, no inline magic numbers.
- Fonts: Vazirmatn via next/font. `<html lang="fa" dir="rtl">`. Use logical properties (`ms-`, `pe-`, `start-`), never left/right.
- Tests: vitest + testing-library, playwright for e2e.
- **No image files under `src/app`** (not even Next's `icon.png`/`apple-icon.png` convention files): all images/icons live in `public/` and are referenced via metadata (`icons`) or `next/image`.
