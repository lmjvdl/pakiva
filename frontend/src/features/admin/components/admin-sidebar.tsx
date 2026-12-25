"use client";

import { ChevronDown, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState, type CSSProperties, type ReactNode } from "react";

import { cn } from "@/lib/cn";
import {
  visibleNavigation,
  type NavGroup,
  type NavItem,
} from "@/features/admin/lib/navigation";
import { useCan } from "@/features/admin/lib/access-context";
import { groupBadge, itemBadge } from "@/features/admin/lib/realtime/badges";
import { useRealtime } from "@/features/admin/lib/realtime/context";

function isActive(pathname: string, href: string): boolean {
  return href === "/admin"
    ? pathname === "/admin"
    : pathname === href || pathname.startsWith(`${href}/`);
}

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-primary/40";

function Badge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="grid min-w-5 place-items-center rounded-full bg-danger px-1.5 py-0.5 text-[0.65rem] font-bold leading-none text-danger-fg tabular-nums">
      {count > 99 ? "۹۹+" : count}
    </span>
  );
}

function GroupIcon({
  group,
  active,
  badge,
}: {
  group: NavGroup;
  active: boolean;
  badge: number;
}) {
  const Icon = group.icon;
  return (
    <span
      className={cn(
        "relative grid size-9 shrink-0 place-items-center rounded-xl transition-smooth",
        active
          ? "bg-primary text-primary-fg shadow-card"
          : "bg-surface-sunken text-fg-muted group-hover/row:text-fg",
      )}
    >
      <Icon className="size-[1.15rem]" aria-hidden />
      {badge > 0 && (
        <span className="absolute -end-1.5 -top-1.5">
          <Badge count={badge} />
        </span>
      )}
    </span>
  );
}

function SubLink({
  item,
  pathname,
  onNavigate,
  badge,
}: {
  item: NavItem;
  pathname: string;
  onNavigate: () => void;
  badge: number;
}) {
  const active = isActive(pathname, item.href);
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "transition-smooth relative flex min-h-10 items-center justify-between gap-2 rounded-lg px-3 text-sm",
        ring,
        active
          ? "bg-primary-soft font-bold text-primary-ink"
          : "text-fg-muted hover:bg-surface-sunken hover:text-fg",
      )}
    >
      <span>{item.label}</span>
      <Badge count={badge} />
    </Link>
  );
}

/** Expanded sidebar group: direct link, or an accordion with a guide line for its items. */
function ExpandedGroup({
  group,
  pathname,
  onNavigate,
}: {
  group: NavGroup;
  pathname: string;
  onNavigate: () => void;
}) {
  const { counts } = useRealtime();
  const groupActive = group.href
    ? isActive(pathname, group.href)
    : (group.items?.some((item) => isActive(pathname, item.href)) ?? false);
  const [open, setOpen] = useState(groupActive);
  const row = cn(
    "group/row transition-smooth flex min-h-12 w-full items-center gap-3 rounded-xl px-2 text-sm",
    ring,
  );
  if (group.href) {
    return (
      <Link
        href={group.href}
        onClick={onNavigate}
        aria-current={groupActive ? "page" : undefined}
        className={cn(
          row,
          groupActive
            ? "font-bold text-primary-ink"
            : "hover:bg-surface-sunken",
        )}
      >
        <GroupIcon
          group={group}
          active={groupActive}
          badge={groupBadge(group, counts)}
        />
        {group.label}
      </Link>
    );
  }
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={cn(
          row,
          groupActive
            ? "font-bold text-primary-ink"
            : "hover:bg-surface-sunken",
        )}
      >
        <GroupIcon
          group={group}
          active={groupActive}
          badge={groupBadge(group, counts)}
        />
        <span className="flex-1 text-start">{group.label}</span>
        <ChevronDown
          aria-hidden
          className={cn(
            "transition-smooth size-4 text-fg-muted",
            open && "rotate-180",
          )}
        />
      </button>
      <div
        className={cn(
          "transition-smooth grid",
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        )}
      >
        <ul className="overflow-hidden" inert={!open}>
          <li className="ms-6 mt-1 flex flex-col gap-0.5 border-s border-border ps-2 pb-1">
            {group.items?.map((item) => (
              <SubLink
                key={item.href}
                item={item}
                pathname={pathname}
                onNavigate={onNavigate}
                badge={itemBadge(item, counts)}
              />
            ))}
          </li>
        </ul>
      </div>
    </div>
  );
}

/** Fixed-position anchor for a flyout: beside the trigger, growing toward the roomier half of the viewport. */
function flyoutPlacement(anchor: HTMLElement): CSSProperties {
  const rect = anchor.getBoundingClientRect();
  const rtl = getComputedStyle(anchor).direction === "rtl";
  const side: CSSProperties = rtl
    ? { right: window.innerWidth - rect.left }
    : { left: rect.right };
  return rect.top > window.innerHeight / 2
    ? { ...side, bottom: window.innerHeight - rect.bottom }
    : { ...side, top: rect.top };
}

/** Collapsed rail entry: just the icon; hover or focus reveals a flyout with the label and sub-items. */
function RailGroup({ group, pathname }: { group: NavGroup; pathname: string }) {
  const { counts } = useRealtime();
  const groupActive = group.href
    ? isActive(pathname, group.href)
    : (group.items?.some((item) => isActive(pathname, item.href)) ?? false);
  const first = group.href ?? group.items?.[0]?.href ?? "/admin";
  const [placement, setPlacement] = useState<CSSProperties>({});
  const [open, setOpen] = useState(false);
  const show = (anchor: HTMLElement) => {
    setPlacement(flyoutPlacement(anchor));
    setOpen(true);
  };
  const hide = () => setOpen(false);
  return (
    <div
      className="relative"
      onMouseEnter={(event) => show(event.currentTarget)}
      onMouseLeave={hide}
      onFocus={(event) => show(event.currentTarget)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) hide();
      }}
    >
      <Link
        href={first}
        aria-label={group.label}
        aria-current={groupActive ? "page" : undefined}
        onClick={hide}
        className={cn(
          "group/row transition-smooth grid size-12 place-items-center rounded-xl hover:bg-surface-sunken",
          ring,
        )}
      >
        <GroupIcon
          group={group}
          active={groupActive}
          badge={groupBadge(group, counts)}
        />
      </Link>
      <div
        style={placement}
        className={cn(
          "fixed z-50 px-2 transition-opacity",
          open ? "visible opacity-100" : "invisible opacity-0",
        )}
      >
        <div className="min-w-44 rounded-2xl border border-border bg-surface-raised p-2 shadow-card">
          <p className="px-3 py-2 text-xs font-black text-fg-muted">
            {group.label}
          </p>
          {group.items && (
            <div className="flex max-h-[70dvh] flex-col gap-0.5 overflow-y-auto">
              {group.items.map((item) => (
                <SubLink
                  key={item.href}
                  item={item}
                  pathname={pathname}
                  onNavigate={hide}
                  badge={itemBadge(item, counts)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MenuSearch({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative">
      <Search
        aria-hidden
        className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted"
      />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="جستجو در منو..."
        aria-label="جستجو در منو"
        className="h-10 w-full rounded-xl border border-border bg-surface ps-9 pe-3 text-sm outline-none transition-smooth focus:border-primary"
      />
    </div>
  );
}

function SearchResults({
  groups,
  query,
  pathname,
  onNavigate,
}: {
  groups: NavGroup[];
  query: string;
  pathname: string;
  onNavigate: () => void;
}): ReactNode {
  const { counts } = useRealtime();
  const needle = query.trim();
  const matches = groups.flatMap((group) => [
    ...(group.href && group.label.includes(needle)
      ? [{ item: { href: group.href, label: group.label }, parent: "" }]
      : []),
    ...(group.items ?? [])
      .filter((item) => item.label.includes(needle))
      .map((item) => ({ item, parent: group.label })),
  ]);
  if (matches.length === 0)
    return (
      <p className="px-3 py-6 text-center text-sm text-fg-muted">
        موردی یافت نشد
      </p>
    );
  return (
    <ul className="flex flex-col gap-0.5">
      {matches.map(({ item, parent }) => (
        <li key={item.href}>
          <SubLink
            item={{
              ...item,
              label: parent ? `${item.label} · ${parent}` : item.label,
            }}
            pathname={pathname}
            onNavigate={onNavigate}
            badge={itemBadge(item, counts)}
          />
        </li>
      ))}
    </ul>
  );
}

interface AdminSidebarProps {
  /** Icon-only rail (desktop). */
  collapsed?: boolean;
  onNavigate: () => void;
}

/** Admin navigation: expanded list with search, or a compact icon rail with flyouts. */
export function AdminSidebar({
  collapsed = false,
  onNavigate,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const can = useCan();
  const groups = useMemo(() => visibleNavigation(can), [can]);
  if (collapsed) {
    return (
      <nav
        aria-label="منوی مدیریت"
        className="flex flex-col items-center gap-1"
      >
        {groups.map((group) => (
          <RailGroup key={group.label} group={group} pathname={pathname} />
        ))}
      </nav>
    );
  }
  return (
    <nav aria-label="منوی مدیریت" className="flex flex-col gap-3">
      <MenuSearch value={query} onChange={setQuery} />
      {query.trim() ? (
        <SearchResults
          groups={groups}
          query={query}
          pathname={pathname}
          onNavigate={() => {
            setQuery("");
            onNavigate();
          }}
        />
      ) : (
        <div className="flex flex-col gap-1">
          {groups.map((group) => (
            <ExpandedGroup
              key={group.label}
              group={group}
              pathname={pathname}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </nav>
  );
}
