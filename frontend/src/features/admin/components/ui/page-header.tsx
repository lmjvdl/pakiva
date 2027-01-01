import type { ReactNode } from "react";

/** Page title row with an optional actions slot; `meta` is a fact about the open record (its date, owner...), never an explanation. */
export function PageHeader({ title, meta, actions }: { title: string; meta?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-xl font-black">{title}</h1>
        {meta && <p className="mt-1 text-sm text-fg-muted">{meta}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
