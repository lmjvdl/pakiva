"use client";

import { useEffect, useRef, useState } from "react";

import type { EnamadBadge } from "@/features/layout/footer/footer-data";

/** Bundled seal shown when enamad.ir does not serve its own image. */
export const ENAMAD_FALLBACK_IMAGE = "/images/enamad.png";

/** Real seals are far larger than this; tiny or empty images mean enamad.ir rejected the request. */
const MIN_SEAL_SIDE = 10;

/** Trust seal linking to the enamad.ir verification page; falls back to a bundled image when the official one fails. */
const SIZES = {
  small: { width: 52, height: 56, className: "h-14 w-auto" },
  large: { width: 94, height: 100, className: "h-24 w-auto" },
} as const;

export function EnamadSeal({ badge, size = "small" }: { badge: EnamadBadge; size?: keyof typeof SIZES }) {
  const { width, height, className } = SIZES[size];
  const [failed, setFailed] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const image = imageRef.current;
    // The image may have finished (or failed) loading before hydration attached the handlers.
    if (image?.complete && (image.naturalWidth < MIN_SEAL_SIDE || image.naturalHeight < MIN_SEAL_SIDE)) setFailed(true);
  }, []);

  return (
    // The seal is verified by enamad.ir through the Referer header, so the link must not use noreferrer.
    <a href={badge.href} target="_blank" rel="noopener" referrerPolicy="origin" aria-label="نماد اعتماد الکترونیکی" className="transition-smooth rounded-xl border border-border bg-surface p-1 hover:border-primary">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imageRef}
        src={failed ? ENAMAD_FALLBACK_IMAGE : badge.image}
        alt="نماد اعتماد الکترونیکی"
        referrerPolicy="origin"
        width={width}
        height={height}
        loading="lazy"
        className={className}
        onError={() => setFailed(true)}
        onLoad={(event) => {
          const { naturalWidth, naturalHeight } = event.currentTarget;
          if (naturalWidth < MIN_SEAL_SIDE || naturalHeight < MIN_SEAL_SIDE) setFailed(true);
        }}
      />
    </a>
  );
}
