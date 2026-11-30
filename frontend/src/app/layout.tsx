import type { Metadata, Viewport } from "next";
import { Vazirmatn } from "next/font/google";
import { headers } from "next/headers";
import type { ReactNode } from "react";

import { ThemeScript } from "@/components/layout/theme-script";
import { Toaster } from "@/components/ui/toaster";
import { publicEnv } from "@/lib/env/public";
import "@/styles/theme.css";

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  variable: "--font-vazirmatn",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(publicEnv.NEXT_PUBLIC_SITE_URL),
  title: {
    default: `${publicEnv.NEXT_PUBLIC_SITE_NAME} | فروشگاه لوازم خانگی و لوازم جانبی دیجیتال`,
    template: `%s | ${publicEnv.NEXT_PUBLIC_SITE_NAME}`,
  },
  description:
    "خرید آنلاین لوازم خانگی و لوازم جانبی دیجیتال: یخچال، ماشین لباسشویی، اجاق گاز، شارژر، هدفون و لوازم جانبی موبایل و لپ‌تاپ با بهترین قیمت و گارانتی معتبر.",
  applicationName: publicEnv.NEXT_PUBLIC_SITE_NAME,
  // Icons live in /public (never in src/app).
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/favicon-16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: publicEnv.NEXT_PUBLIC_SITE_NAME,
    images: ["/brand/og-image.png"],
  },
  twitter: { card: "summary_large_image", images: ["/brand/twitter-image.png"] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable} suppressHydrationWarning>
      <head>
        <ThemeScript nonce={nonce} />
      </head>
      <body className="antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
