import type { ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

type Variant = "primary" | "soft" | "ghost" | "danger" | "danger-ghost";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-primary-fg hover:bg-primary-strong",
  soft: "bg-primary-soft text-primary-ink hover:bg-surface-sunken",
  ghost: "text-fg hover:bg-surface-sunken",
  danger: "bg-danger text-danger-fg hover:opacity-90",
  "danger-ghost": "text-danger hover:bg-danger/10",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

/** Base button with token-driven variants. */
export function Button({ variant = "primary", className, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "transition-smooth inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-medium",
        "active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
