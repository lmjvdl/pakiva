import Image from "next/image";
import { Package } from "lucide-react";

import { cn } from "@/lib/cn";
import { mediaUrl } from "@/lib/media";

interface MediaImageProps {
  src: string | null | undefined;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
  fit?: "cover" | "contain";
  /** Re-encode quality: 85 by default; use 95 for large hero art and logos. */
  quality?: 75 | 85 | 95;
}

/** Fills its (relative) parent with a backend image, or a neutral placeholder. */
export function MediaImage({ src, alt, sizes, className, priority, fit = "cover", quality = 85 }: MediaImageProps) {
  const url = mediaUrl(src);
  if (!url) {
    return (
      <div className={cn("flex size-full items-center justify-center bg-surface-sunken text-fg-muted", className)}>
        <Package aria-hidden className="size-1/3" strokeWidth={1.25} />
      </div>
    );
  }
  return <Image src={url} alt={alt} fill sizes={sizes} quality={quality} priority={priority} className={cn(fit === "contain" ? "object-contain" : "object-cover", className)} />;
}
