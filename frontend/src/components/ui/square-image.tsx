import { ImageOff } from "lucide-react";

import { cn } from "@/lib/cn";

interface SquareImageProps {
  src: string | null | undefined;
  alt?: string;
  /** Size and any extra looks of the frame, e.g. "size-20". */
  className: string;
}

/** Bordered 1:1 thumbnail that always shows the whole picture: never cropped, zoomed or stretched, whatever its shape. */
export function SquareImage({ src, alt = "", className }: SquareImageProps) {
  return (
    <span className={cn("relative block aspect-square shrink-0 overflow-hidden rounded-xl border border-border bg-surface-raised text-fg-muted", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- arbitrary backend media, authenticated photos and local previews
        <img src={src} alt={alt} loading="lazy" className="absolute inset-0 size-full object-contain" />
      ) : (
        <ImageOff aria-hidden className="absolute inset-0 m-auto size-5" />
      )}
    </span>
  );
}
