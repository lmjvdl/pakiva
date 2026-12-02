import { cn } from "@/lib/cn";

interface ColorDotProps {
  hex: string;
  className?: string;
}

/** Round color swatch; the color is catalog data from the API, so it is applied inline. */
export function ColorDot({ hex, className }: ColorDotProps) {
  return <span aria-hidden className={cn("inline-block size-4 shrink-0 rounded-full border border-border", className)} style={{ backgroundColor: hex }} />;
}
