import { MessageCircle, Send } from "lucide-react";
import type { ReactNode } from "react";

import type { SocialLink } from "@/features/layout/footer/footer-data";

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Brand glyphs are not part of lucide-react, so the two missing ones are drawn here. */
const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" className="size-5" aria-hidden {...stroke}>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
  </svg>
);

const LinkedinIcon = () => (
  <svg viewBox="0 0 24 24" className="size-5" aria-hidden {...stroke}>
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect x="2" y="9" width="4" height="12" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

const icons: Record<SocialLink["id"], ReactNode> = {
  instagram: <InstagramIcon />,
  telegram: <Send className="size-5" />,
  whatsapp: <MessageCircle className="size-5" />,
  linkedin: <LinkedinIcon />,
};

/** Round icon links to the configured social networks. */
export function SocialIcons({ links }: { links: SocialLink[] }) {
  if (links.length === 0) return null;
  return (
    <ul className="flex items-center gap-2" aria-label="شبکه‌های اجتماعی">
      {links.map((link) => (
        <li key={link.id}>
          <a
            href={link.href}
            target="_blank"
            rel="noopener noreferrer me"
            aria-label={link.label}
            className="transition-smooth flex size-10 items-center justify-center rounded-full border border-border text-fg-muted hover:-translate-y-0.5 hover:border-primary hover:bg-primary-soft hover:text-primary-ink"
          >
            {icons[link.id]}
          </a>
        </li>
      ))}
    </ul>
  );
}
