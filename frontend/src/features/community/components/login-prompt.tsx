"use client";

import { LogIn } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { strings } from "@/lib/strings";

interface LoginPromptProps {
  /** Page fragment to return to after signing in. */
  anchor?: string;
  message?: string;
}

/** Call to action shown to guests where signing in is required. */
export function LoginPrompt({ anchor, message = strings.communityLoginPrompt }: LoginPromptProps) {
  const pathname = usePathname();
  const next = `${pathname}${anchor ? `#${anchor}` : ""}`;
  return (
    <div className="flex flex-col items-start gap-3 rounded-card border border-dashed border-border bg-surface-sunken p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-fg-muted">{message}</p>
      <Link
        href={`/login?next=${encodeURIComponent(next)}`}
        className="transition-smooth inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-fg hover:bg-primary-strong"
      >
        <LogIn className="size-4" aria-hidden />
        {strings.communityLoginAction}
      </Link>
    </div>
  );
}
