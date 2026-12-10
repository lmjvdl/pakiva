import { adminNavigation } from "@/features/admin/lib/navigation";

export interface AdminCrumb {
  label: string;
  /** Groups are not pages, so they have no link. */
  href?: string;
}

const ROOT: AdminCrumb = { label: "پنل مدیریت", href: "/admin" };

/** Breadcrumb trail for an admin pathname: root › group › section › (new | edit/details). */
export function buildAdminCrumbs(pathname: string): AdminCrumb[] {
  if (pathname === "/admin") return [];
  let best: { group: string; label: string; href: string } | null = null;
  for (const group of adminNavigation) {
    for (const item of group.items ?? []) {
      const matches = pathname === item.href || pathname.startsWith(`${item.href}/`);
      if (matches && (!best || item.href.length > best.href.length)) best = { group: group.label, label: item.label, href: item.href };
    }
    if (group.href && group.href !== "/admin" && pathname.startsWith(group.href)) best = { group: "", label: group.label, href: group.href };
  }
  const trail: AdminCrumb[] = [ROOT];
  if (!best) return trail;
  if (best.group) trail.push({ label: best.group });
  const rest = pathname.slice(best.href.length).split("/").filter(Boolean);
  trail.push({ label: best.label, ...(rest.length > 0 ? { href: best.href } : {}) });
  if (rest[0] === "new") trail.push({ label: "جدید" });
  else if (rest[1] === "results") trail.push({ label: "ویرایش", href: `${best.href}/${rest[0]}` }, { label: "نتایج" });
  else if (rest.length > 0) trail.push({ label: pathname.includes("/orders") || pathname.includes("/tickets") || pathname.includes("/users") || pathname.includes("/stocktakes") ? "جزئیات" : "ویرایش" });
  return trail;
}
