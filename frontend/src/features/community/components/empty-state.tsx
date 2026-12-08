import type { LucideIcon } from "lucide-react";

export function EmptyState({ icon: Icon, children }: { icon: LucideIcon; children: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-border px-4 py-10 text-center text-sm text-fg-muted">
      <Icon className="size-8 text-border" aria-hidden />
      <p>{children}</p>
    </div>
  );
}
