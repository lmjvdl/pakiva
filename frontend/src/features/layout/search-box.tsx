import { Search } from "lucide-react";

import { strings } from "@/lib/strings";

/** GET-based search form (works without JS and is crawlable via SearchAction). */
export function SearchBox() {
  return (
    <form action="/search" role="search" className="relative flex-1">
      <Search aria-hidden className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" />
      <input
        name="search"
        type="search"
        placeholder={strings.search}
        aria-label={strings.search}
        className="transition-smooth h-11 w-full rounded-xl border border-transparent bg-surface-sunken ps-10 pe-3 text-sm outline-none focus:border-primary focus:bg-surface-raised"
      />
    </form>
  );
}
