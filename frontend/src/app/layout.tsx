import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { headers } from "next/headers";
import type { ReactNode } from "react";

import { Analytics } from "@/features/analytics/components/analytics";
import { ThemeScript } from "@/components/layout/theme-script";
import { KeepFocusedFieldVisible } from "@/features/layout/keep-focused-field-visible";
import { VpnNotice } from "@/features/geo/components/vpn-notice";
import { PwaProvider } from "@/features/pwa/pwa-provider";
import { Toaster } from "@/components/ui/toaster";
import { isOutsideIran } from "@/lib/geo";
import { publicEnv } from "@/lib/env/public";
import { OG_SIZE, ogCard } from "@/lib/og/cards";
import { PWA_THEME_COLORS } from "@/lib/pwa/theme-colors";
import "@/styles/theme.css";
import "@/styles/rich-content.css";

const pelak = localFont({
  src: [
    { path: "../assets/fonts/pelak/PelakFA-Thin.woff2", weight: "200", style: "normal" },
    { path: "../assets/fonts/pelak/PelakFA-Light.woff2", weight: "300", style: "normal" },
    { path: "../assets/fonts/pelak/PelakFA-Regular.woff2", weight: "400", style: "normal" },
    { path: "../assets/fonts/pelak/PelakFA-Medium.woff2", weight: "500", style: "normal" },
    { path: "../assets/fonts/pelak/PelakFA-SemiBold.woff2", weight: "600", style: "normal" },
    { path: "../assets/fonts/pelak/PelakFA-Bold.woff2", weight: "700", style: "normal" },
    { path: "../assets/fonts/pelak/PelakFA-ExtraBold.woff2", weight: "800", style: "normal" },
    { path: "../assets/fonts/pelak/PelakFA-Black.woff2", weight: "900", style: "normal" },
  ],
  variable: "--font-pelak",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(publicEnv.NEXT_PUBLIC_SITE_URL),
  title: {
    default: `${publicEnv.NEXT_PUBLIC_SITE_NAME} | فروشگاه لوازم خانگی`,
    template: `%s | ${publicEnv.NEXT_PUBLIC_SITE_NAME}`,
  },
  description:
    "خرید آنلاین لوازم خانگی: یخچال، فریزر، ماشین لباسشویی، ظرفشویی، اجاق گاز، مایکروویو و لوازم آشپزخانه با بهترین قیمت و گارانتی معتبر.",
  applicationName: publicEnv.NEXT_PUBLIC_SITE_NAME,
  appleWebApp: { capable: true, title: publicEnv.NEXT_PUBLIC_SITE_NAME, statusBarStyle: "default" },
  formatDetection: { telephone: false },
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
    images: [{ url: ogCard("default"), ...OG_SIZE, type: "image/jpeg" }],
  },
  twitter: { card: "summary_large_image", images: [ogCard("default")] },
  verification: publicEnv.NEXT_PUBLIC_GSC_VERIFICATION ? { google: publicEnv.NEXT_PUBLIC_GSC_VERIFICATION } : undefined,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  colorScheme: "light",
  themeColor: PWA_THEME_COLORS.light,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const requestHeaders = await headers();
  const nonce = requestHeaders.get("x-nonce") ?? undefined;
  const measurementId = publicEnv.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? "";
  const analyticsEnabled = process.env.NODE_ENV === "production" && measurementId !== "";
  return (
    <html lang="fa" dir="rtl" className={pelak.variable} suppressHydrationWarning>
      <head>
        <ThemeScript nonce={nonce} />
      </head>
      <body className="antialiased">
        {children}
        <Toaster />
        <KeepFocusedFieldVisible />
        <PwaProvider />
        {analyticsEnabled && <Analytics measurementId={measurementId} nonce={nonce} />}
        {isOutsideIran(requestHeaders) && <VpnNotice />}
      </body>
    </html>
  );
}
