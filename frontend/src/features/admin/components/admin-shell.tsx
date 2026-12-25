"use client";

import { LogOut, Menu, PanelRightClose, PanelRightOpen, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/cn";
import { OnlineVisitors } from "@/features/admin/components/online-visitors";
import { AccessGate } from "@/features/admin/components/access-gate";
import { AdminBreadcrumbs } from "@/features/admin/components/admin-breadcrumbs";
import { AdminSidebar } from "@/features/admin/components/admin-sidebar";
import { NotificationBell } from "@/features/admin/components/notifications/notification-bell";
import { TooltipHost } from "@/features/admin/components/ui/tooltip-host";
import { RealtimeToast } from "@/features/admin/components/realtime-toast";
import { NotificationsProvider } from "@/features/admin/lib/notifications/context";
import { RealtimeProvider } from "@/features/admin/lib/realtime/context";
import { useSidebarCollapsed } from "@/features/admin/lib/use-sidebar-collapsed";

/** Admin chrome: sticky sidebar on desktop, slide-over drawer on mobile. */
export function AdminShell({
  children,
  username,
}: {
  children: ReactNode;
  username: string;
}) {
  const [open, setOpen] = useState(false);
  const [collapsed, toggleCollapsed] = useSidebarCollapsed();
  const Toggle = collapsed ? PanelRightOpen : PanelRightClose;
  return (
    <RealtimeProvider>
      <NotificationsProvider>
        <div
          className={cn(
            "min-h-dvh lg:grid",
            collapsed ? "lg:grid-cols-[5rem_1fr]" : "lg:grid-cols-[17rem_1fr]",
          )}
        >
          <RealtimeToast />
          <aside className="relative z-40 hidden border-e border-border bg-surface-raised lg:block">
            <div
              className={cn(
                "sticky top-0 flex max-h-dvh flex-col gap-4 p-3",
                collapsed ? "items-center" : "overflow-y-auto p-4",
              )}
            >
              <Link
                href="/admin"
                aria-label="پنل مدیریت"
                className="flex h-12 items-center gap-2.5 px-1"
              >
                <Image
                  src="/brand/logo.png"
                  alt=""
                  width={36}
                  height={36}
                  className="shrink-0 dark:hidden"
                />
                <Image
                  src="/brand/logo-on-dark.png"
                  alt=""
                  width={36}
                  height={36}
                  className="hidden shrink-0 dark:block"
                />
                {!collapsed && (
                  <span className="font-black text-primary-ink">
                    پنل مدیریت
                  </span>
                )}
              </Link>
              <AdminSidebar
                collapsed={collapsed}
                onNavigate={() => undefined}
              />
            </div>
          </aside>

          <div
            className={cn(
              "fixed inset-0 z-40 overflow-hidden lg:hidden",
              !open && "pointer-events-none",
            )}
          >
            <div
              onClick={() => setOpen(false)}
              className={cn(
                "transition-smooth absolute inset-0 bg-scrim opacity-0 backdrop-blur-sm",
                open && "opacity-100",
              )}
            />
            <aside
              aria-hidden={!open}
              className={cn(
                "transition-smooth absolute inset-y-0 inset-s-0 w-[min(18rem,85vw)] overflow-y-auto bg-surface-raised p-4 shadow-card",
                open ? "translate-x-0" : "translate-x-full",
              )}
            >
              <button
                type="button"
                aria-label="بستن"
                onClick={() => setOpen(false)}
                className="mb-3 flex size-11 items-center justify-center rounded-full hover:bg-surface-sunken"
              >
                <X className="size-5" />
              </button>
              <AdminSidebar onNavigate={() => setOpen(false)} />
            </aside>
          </div>

          <div className="min-w-0">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-glass px-4 backdrop-blur-xl">
              <button
                type="button"
                aria-label="منو"
                onClick={() => setOpen(true)}
                className="grid size-11 place-items-center rounded-full hover:bg-surface-sunken lg:hidden"
              >
                <Menu className="size-5" />
              </button>
              <button
                type="button"
                aria-label={collapsed ? "باز کردن منو" : "جمع کردن منو"}
                aria-pressed={collapsed}
                onClick={toggleCollapsed}
                className="transition-smooth hidden size-10 place-items-center rounded-full text-fg-muted hover:bg-surface-sunken hover:text-fg lg:grid"
              >
                <Toggle className="size-5" />
              </button>
              <span className="min-w-0 flex-1 truncate text-sm text-fg-muted">
                {username}
              </span>
              <OnlineVisitors />
              <NotificationBell />
              <Link
                href="/"
                target="_blank"
                className="shrink-0 text-sm text-primary-ink max-sm:hidden"
              >
                مشاهده فروشگاه
              </Link>
              <ThemeToggle />
              <form action="/admin-session/logout" method="post">
                <button
                  type="submit"
                  aria-label="خروج"
                  className="rounded-full p-2 hover:bg-surface-sunken"
                >
                  <LogOut className="size-5" />
                </button>
              </form>
            </header>
            <main className="animate-fade-up mx-auto max-w-[120rem] p-4 sm:p-6">
              <AdminBreadcrumbs />
              <TooltipHost><AccessGate>{children}</AccessGate></TooltipHost>
            </main>
          </div>
        </div>
      </NotificationsProvider>
    </RealtimeProvider>
  );
}
