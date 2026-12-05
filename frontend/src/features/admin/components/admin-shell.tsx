"use client";

import { ChevronDown, LogOut, Menu, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/cn";
import { OnlineVisitors } from "@/features/admin/components/online-visitors";
import { AdminBreadcrumbs } from "@/features/admin/components/admin-breadcrumbs";
import { adminNavigation, type NavGroup } from "@/features/admin/lib/navigation";

function isActive(pathname: string, href: string): boolean {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}

function Group({ group, pathname, onNavigate }: { group: NavGroup; pathname: string; onNavigate: () => void }) {
  const hasActive = group.items?.some((item) => isActive(pathname, item.href)) ?? false;
  const [open, setOpen] = useState(hasActive);
  const Icon = group.icon;
  const row = "transition-smooth flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm";
  if (group.href) {
    const active = isActive(pathname, group.href);
    return (
      <Link href={group.href} onClick={onNavigate} className={cn(row, active ? "bg-primary text-primary-fg" : "hover:bg-surface-sunken")}>
        <Icon className="size-5" />{group.label}
      </Link>
    );
  }
  return (
    <div>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className={cn(row, hasActive ? "font-bold text-primary-ink" : "hover:bg-surface-sunken")}>
        <Icon className="size-5" />
        <span className="flex-1 text-start">{group.label}</span>
        <ChevronDown className={cn("transition-smooth size-4", open && "rotate-180")} />
      </button>
      <div className={cn("transition-smooth grid", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
        <ul className="overflow-hidden">
          {group.items?.map((item) => (
            <li key={item.href}>
              <Link href={item.href} onClick={onNavigate} className={cn("transition-smooth ms-8 block rounded-lg px-3 py-2 text-sm", isActive(pathname, item.href) ? "bg-primary-soft font-medium text-primary-ink" : "text-fg-muted hover:text-fg")}>
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Sidebar({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="منوی مدیریت" className="flex flex-col gap-1">
      {adminNavigation.map((group) => <Group key={group.label} group={group} pathname={pathname} onNavigate={onNavigate} />)}
    </nav>
  );
}

/** Admin chrome: sticky sidebar on desktop, slide-over drawer on mobile. */
export function AdminShell({ children, username }: { children: ReactNode; username: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="hidden border-e border-border bg-surface-raised lg:block">
        <div className="sticky top-0 flex max-h-dvh flex-col gap-4 overflow-y-auto p-4">
          <Link href="/admin" className="flex items-center gap-2 px-2 py-1"><Image src="/brand/logo.png" alt="" width={32} height={32} className="dark:hidden" /><Image src="/brand/logo-on-dark.png" alt="" width={32} height={32} className="hidden dark:block" /><span className="font-black text-primary-ink">پنل مدیریت</span></Link>
          <Sidebar onNavigate={() => undefined} />
        </div>
      </aside>

      <div className={cn("fixed inset-0 z-40 lg:hidden", !open && "pointer-events-none")}>
        <div onClick={() => setOpen(false)} className={cn("transition-smooth absolute inset-0 bg-scrim opacity-0 backdrop-blur-sm", open && "opacity-100")} />
        <aside aria-hidden={!open} className={cn("transition-smooth absolute inset-y-0 inset-s-0 w-[min(18rem,85vw)] overflow-y-auto bg-surface-raised p-4 shadow-card", open ? "translate-x-0" : "translate-x-full")}>
          <button type="button" aria-label="بستن" onClick={() => setOpen(false)} className="mb-3 flex size-11 items-center justify-center rounded-full hover:bg-surface-sunken"><X className="size-5" /></button>
          <Sidebar onNavigate={() => setOpen(false)} />
        </aside>
      </div>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-glass px-4 backdrop-blur-xl">
          <button type="button" aria-label="منو" onClick={() => setOpen(true)} className="rounded-full p-2 hover:bg-surface-sunken lg:hidden"><Menu className="size-5" /></button>
          <span className="min-w-0 flex-1 truncate text-sm text-fg-muted">{username}</span>
          <OnlineVisitors />
          <Link href="/" target="_blank" className="shrink-0 text-sm text-primary-ink max-sm:hidden">مشاهده فروشگاه</Link>
          <ThemeToggle />
          <form action="/admin-session/logout" method="post">
            <button type="submit" aria-label="خروج" className="rounded-full p-2 hover:bg-surface-sunken"><LogOut className="size-5" /></button>
          </form>
        </header>
        <main className="animate-fade-up mx-auto max-w-[120rem] p-4 sm:p-6">
          <AdminBreadcrumbs />
          {children}
        </main>
      </div>
    </div>
  );
}
