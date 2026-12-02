import { BadgePercent, Blend, CookingPot, Fan, Microwave, Refrigerator, Sparkles, WashingMachine, type LucideIcon } from "lucide-react";

import type { HeroIconName } from "@/features/home/hero-slides";

interface ArtSet {
  main: LucideIcon;
  satellites: [LucideIcon, LucideIcon, LucideIcon];
}

const sets: Record<HeroIconName, ArtSet> = {
  appliance: { main: Refrigerator, satellites: [WashingMachine, Fan, Microwave] },
  offer: { main: Sparkles, satellites: [BadgePercent, Refrigerator, WashingMachine] },
  kitchen: { main: CookingPot, satellites: [Microwave, Blend, Refrigerator] },
};

const glass =
  "absolute flex items-center justify-center rounded-2xl border border-current/20 bg-surface-raised/25 shadow-card backdrop-blur-md";

/** Decorative composition for slides without a photo: orbit rings, a hero icon and floating glass chips. */
export function HeroArt({ name }: { name: HeroIconName }) {
  const { main: Main, satellites } = sets[name];
  const [A, B, C] = satellites;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-y-0 start-auto end-0 hidden w-1/2 items-center justify-center md:flex">
      <div className="relative size-72 lg:size-[22rem]">
        <span className="absolute inset-0 rounded-full border border-current/20" />
        <span className="absolute inset-8 rounded-full border border-dashed border-current/25" />
        <span className="absolute inset-16 rounded-full bg-surface-raised/20 shadow-card backdrop-blur-sm" />
        <Main strokeWidth={1.25} className="transition-smooth absolute inset-[26%] size-[48%] group-hover:scale-105" />
        <span className={`${glass} -start-2 top-10 size-14`}><A className="size-6" /></span>
        <span className={`${glass} -end-3 top-1/2 size-12`}><B className="size-6" /></span>
        <span className={`${glass} bottom-6 start-12 size-12`}><C className="size-6" /></span>
      </div>
    </div>
  );
}
