import { ChevronLeft, Headphones, Refrigerator, Sparkles, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { MediaImage } from "@/components/ui/media-image";
import { cn } from "@/lib/cn";
import type { HeroIconName, HeroSlide } from "@/features/home/hero-slides";

const icons: Record<HeroIconName, LucideIcon> = { appliance: Refrigerator, offer: Sparkles, accessory: Headphones };

const tones = {
  primary: "bg-[linear-gradient(135deg,var(--primary),color-mix(in_oklab,var(--primary)_60%,var(--accent)))] text-primary-fg",
  accent: "bg-[linear-gradient(135deg,var(--accent),color-mix(in_oklab,var(--accent)_60%,var(--primary)))] text-accent-fg",
} as const;

/** One banner slide: gradient canvas, soft decorative shapes, copy and a call-to-action. */
export function HeroSlideCard({ slide, priority }: { slide: HeroSlide; priority: boolean }) {
  const Icon = slide.icon ? icons[slide.icon] : undefined;
  return (
    <Link
      href={slide.href}
      className={cn(
        "group relative flex min-h-64 min-w-0 shrink-0 grow-0 basis-full flex-col justify-center gap-3 overflow-hidden p-6 sm:min-h-80 sm:p-12 lg:min-h-96",
        tones[slide.tone],
      )}
    >
      {slide.image ? (
        <>
          <MediaImage src={slide.image} alt={slide.title} sizes="(min-width: 1280px) 760px, 100vw" priority={priority} />
          <span className="absolute inset-0 bg-scrim" aria-hidden />
        </>
      ) : (
        <>
          <span aria-hidden className="absolute -start-16 -top-20 size-72 rounded-full bg-current opacity-10" />
          <span aria-hidden className="absolute -bottom-24 start-1/3 size-64 rounded-full bg-current opacity-10" />
          {Icon && (
            <Icon
              aria-hidden
              strokeWidth={1.25}
              className="transition-smooth absolute -bottom-6 -start-4 size-52 opacity-25 group-hover:scale-105 sm:size-72"
            />
          )}
        </>
      )}
      <div className="relative ms-auto flex max-w-md flex-col items-start gap-3 sm:max-w-lg">
        {slide.eyebrow && (
          <span className="rounded-full bg-current/15 px-3 py-1 text-xs font-bold backdrop-blur-sm">{slide.eyebrow}</span>
        )}
        <h2 className="text-3xl font-black leading-snug sm:text-5xl">{slide.title}</h2>
        {slide.subtitle && <p className="text-sm leading-7 opacity-90 sm:text-lg">{slide.subtitle}</p>}
        {slide.cta && (
          <span className="transition-smooth mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-surface-raised px-5 text-sm font-bold text-fg shadow-card group-hover:-translate-y-0.5">
            {slide.cta}
            <ChevronLeft className="size-4" aria-hidden />
          </span>
        )}
      </div>
    </Link>
  );
}
