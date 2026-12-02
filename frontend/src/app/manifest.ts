import type { MetadataRoute } from "next";

import { publicEnv } from "@/lib/env/public";
import { PWA_THEME_COLORS } from "@/lib/pwa/theme-colors";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${publicEnv.NEXT_PUBLIC_SITE_NAME} | فروشگاه لوازم خانگی`,
    short_name: publicEnv.NEXT_PUBLIC_SITE_NAME,
    description: "خرید آنلاین لوازم خانگی با بهترین قیمت و گارانتی معتبر",
    lang: "fa",
    dir: "rtl",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    display_override: ["window-controls-overlay", "standalone", "minimal-ui"],
    orientation: "portrait",
    categories: ["shopping", "lifestyle"],
    theme_color: PWA_THEME_COLORS.light,
    background_color: PWA_THEME_COLORS.light,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "سبد خرید", url: "/cart?source=shortcut", icons: [{ src: "/icons/shortcut-cart.png", sizes: "192x192", type: "image/png" }] },
      { name: "جستجو", url: "/search?source=shortcut", icons: [{ src: "/icons/shortcut-search.png", sizes: "192x192", type: "image/png" }] },
      { name: "پیشنهادهای شگفت‌انگیز", url: "/amazing?source=shortcut", icons: [{ src: "/icons/shortcut-amazing.png", sizes: "192x192", type: "image/png" }] },
      { name: "پیگیری سفارش‌ها", url: "/orders?source=shortcut", icons: [{ src: "/icons/shortcut-orders.png", sizes: "192x192", type: "image/png" }] },
    ],
    screenshots: [
      { src: "/brand/og-image.png", sizes: "1200x630", type: "image/png", form_factor: "wide", label: "فروشگاه لوازم خانگی هوم‌پلاس" },
    ],
    share_target: { action: "/search", method: "GET", params: { text: "search", title: "search" } },
    prefer_related_applications: false,
  };
}
