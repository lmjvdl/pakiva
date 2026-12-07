import Image from "next/image";

import { cn } from "@/lib/cn";
import { mediaUrl } from "@/lib/media";

/** Logo of a contact channel type, uploaded by the admin (rounded square, so it needs no frame of its own). */
export function ChannelIcon({ logo, className }: { logo: string; className?: string }) {
  const src = mediaUrl(logo);
  if (!src) return null;
  return <Image src={src} alt="" width={96} height={96} unoptimized className={cn("size-5 rounded-[22%]", className)} />;
}
