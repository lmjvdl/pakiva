---
name: ui-ux-theme
description: Design system, theming, motion, and UX rules. Use for any UI work.
---
# UI/UX rules
- Digikala-like IA: right drawer (desktop) with nested categories; mobile glass bottom bar (Home, Categories, Cart, Profile) with backdrop-blur, Home active by default.
- Theme: semantic tokens only (`--color-surface`, `--color-primary`, `--color-fg-muted`, ...) defined in ONE file `src/styles/theme.css` via Tailwind `@theme`, with a dark override. Derived scales use `color-mix`/token references so changing the brand color re-themes everything. No hex/rgb/hsl/oklch literals outside theme.css; no raw palette classes like `bg-red-500` — use semantic utilities.
- Minimal, calm, not too dark/light. Generous spacing, rounded-2xl, soft shadows.
- Motion: only transform/opacity transitions, 150–300ms, ease-out; View Transitions API where supported; skeletons for loading; `motion-reduce` respected.
- Product card shows image, name, brand, original price struck through, discount badge, final price in Toman (Persian digits).
- Sliders: embla-carousel (RTL aware). Brand slider small boxes (icon + name).
- Accessible: focus rings, aria labels, 44px touch targets.
