"use client";

import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

import { ANALYTICS_CURRENCY, isTrackedPath, track } from "@/lib/analytics/events";

interface AnalyticsProps {
  measurementId: string;
  nonce: string | undefined;
}

/** Sends a page_view on every client-side navigation (automatic history tracking is turned off). */
function PageViews() {
  const pathname = usePathname();
  const search = useSearchParams().toString();

  useEffect(() => {
    if (!isTrackedPath(pathname)) return;
    const path = search ? `${pathname}?${search}` : pathname;
    track({
      name: "page_view",
      params: { page_path: path, page_location: `${window.location.origin}${path}`, page_title: document.title },
    });
  }, [pathname, search]);

  return null;
}

/** Loads Google Analytics 4 with the request nonce (strict CSP) and tracks page views. */
export function Analytics({ measurementId, nonce }: AnalyticsProps) {
  return (
    <>
      <Script id="ga-init" nonce={nonce} strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());gtag('config','${measurementId}',{send_page_view:false,allow_google_signals:false,currency:'${ANALYTICS_CURRENCY}'});`}
      </Script>
      <Script
        id="ga-tag"
        nonce={nonce}
        strategy="afterInteractive"
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
      />
      <Suspense fallback={null}>
        <PageViews />
      </Suspense>
    </>
  );
}
