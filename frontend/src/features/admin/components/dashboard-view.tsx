"use client";

import { AlertTriangle, Clock, Megaphone, MessageCircle, MessageSquareText, MessagesSquare, PackageX, Truck, Undo2, Images } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { BarList } from "@/features/admin/components/charts/bar-list";
import { Donut } from "@/features/admin/components/charts/donut";
import { LineChart } from "@/features/admin/components/charts/line-chart";
import { DateRangeBar } from "@/features/admin/components/date-range-bar";
import { Card } from "@/features/admin/components/ui/card";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { StatCard } from "@/features/admin/components/ui/stat-card";
import { defaultRange, rangeParams } from "@/features/admin/lib/range";
import { record, rows as rowsOf, str, num } from "@/features/admin/lib/row";
import { useRealtime } from "@/features/admin/lib/realtime/context";
import { useLiveVersion } from "@/features/admin/lib/realtime/use-live-version";
import { useAdminRow } from "@/features/admin/lib/use-admin-row";
import { cn } from "@/lib/cn";
import { formatNumber, formatToman } from "@/lib/format";
import { NegativePointsCard } from "@/features/admin/components/negative-points-card";

const attention = [
  { key: "orders_to_process", label: "سفارش در انتظار پردازش", href: "/admin/orders?status=paid", icon: Truck },
  { key: "open_tickets", label: "تیکت منتظر پاسخ", href: "/admin/tickets", icon: Clock },
  { key: "overdue_tickets", label: "تیکت خارج از SLA", href: "/admin/tickets?overdue=true", icon: AlertTriangle },
  { key: "low_stock", label: "کالای کم‌موجود", href: "/admin/inventory/stock?status=low", icon: PackageX },
  { key: "pending_returns", label: "درخواست مرجوعی جدید", href: "/admin/returns?status=requested", icon: Undo2 },
  { key: "cancellations_to_refund", label: "سفارش لغو‌شده در انتظار بازپرداخت", href: "/admin/orders?refund=pending", icon: Undo2 },
  { key: "returns_to_refund", label: "مرجوعی در انتظار بازپرداخت", href: "/admin/returns?status=received", icon: Undo2 },
] as const;

const communityAttention = [
  { key: "pending_reviews", label: "دیدگاه در انتظار بررسی", href: "/admin/reviews", icon: MessageSquareText },
  { key: "pending_buyer_photos", label: "تصویر خریدار در انتظار بررسی", href: "/admin/buyer-photos", icon: Images },
  { key: "pending_questions", label: "پرسش در انتظار بررسی", href: "/admin/questions", icon: MessagesSquare },
  { key: "pending_comments", label: "دیدگاه مقاله در انتظار بررسی", href: "/admin/comments", icon: MessageCircle },
  { key: "new_feedback", label: "پیام جدید انتقادات و پیشنهادات", href: "/admin/feedback", icon: Megaphone },
] as const;

/** Admin home: KPIs vs previous period, action items, trend, status split and top products. */
export function DashboardView() {
  const [range, setRange] = useState(() => defaultRange("30", "day"));
  const params = rangeParams(range);
  const { snapshot } = useRealtime();
  const orders = useLiveVersion("/admin/orders");
  const { data, loading } = useAdminRow("reports/overview/", params, orders);
  const top = useAdminRow("reports/products/", params, orders);

  const summary = data ? record(data, "summary") : {};
  const deltas = data ? record(data, "deltas") : {};
  const live = snapshot ?? (data ? record(data, "live") : {});
  const series = data ? rowsOf(data, "series") : [];
  const byStatus = data ? rowsOf(record(data, "orders"), "by_status") : [];
  const topRows = top.data ? rowsOf(record(top.data, "table"), "rows").slice(0, 6) : [];
  const community = data ? record(data, "community") : {};
  const delta = (key: string): number | null => (typeof deltas[key] === "number" ? (deltas[key] as number) : null);

  return (
    <div>
      <PageHeader title="داشبورد" description="نمای کلی کسب‌وکار در بازه‌ی انتخابی؛ مقایسه با بازه‌ی قبل از همان طول." />
      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {attention.map(({ key, label, href, icon: Icon }) => {
          const count = num(live, key);
          return (
            <Link key={key} href={href} className={cn("transition-smooth flex items-center gap-3 rounded-card border p-4 hover:-translate-y-0.5 hover:shadow-card", count > 0 ? "border-warning/50 bg-warning/10" : "border-border bg-surface-raised")}>
              <Icon className="size-6 shrink-0 text-fg-muted" />
              <span><b className="block text-lg">{formatNumber(count)}</b><span className="text-xs text-fg-muted">{label}</span></span>
            </Link>
          );
        })}
      </div>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {communityAttention.map(({ key, label, href, icon: Icon }) => {
          const count = num(live, key);
          return (
            <Link key={key} href={href} className={cn("transition-smooth flex items-center gap-3 rounded-card border p-4 hover:-translate-y-0.5 hover:shadow-card", count > 0 ? "border-primary/50 bg-primary-soft" : "border-border bg-surface-raised")}>
              <Icon className="size-6 shrink-0 text-fg-muted" />
              <span><b className="block text-lg">{formatNumber(count)}</b><span className="text-xs text-fg-muted">{label}</span></span>
            </Link>
          );
        })}
      </div>
      <DateRangeBar value={range} onChange={setRange} showGranularity />
      <div className={cn("transition-opacity", loading && "opacity-60")}>
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
          <StatCard label="فروش کالا" value={formatToman(num(summary, "revenue"))} delta={delta("revenue")} />
          <StatCard label="سود ناخالص" value={formatToman(num(summary, "profit"))} delta={delta("profit")} hint={`حاشیه ${formatNumber(num(summary, "margin"))}٪`} />
          <StatCard label="سفارش‌ها" value={formatNumber(num(summary, "orders"))} delta={delta("orders")} />
          <StatCard label="کالای فروخته‌شده" value={formatNumber(num(summary, "units"))} delta={delta("units")} />
          <StatCard label="میانگین سبد" value={formatToman(num(summary, "aov"))} />
          <StatCard label="تخفیف داده‌شده" value={formatToman(num(summary, "discount"))} />
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card title="روند فروش و سود" className="lg:col-span-2">
            {series.length > 0 ? (
              <LineChart
                points={series.map((row) => ({ label: str(row, "label"), values: [num(row, "revenue"), num(row, "profit")] }))}
                series={[{ name: "فروش", tone: "primary" }, { name: "سود", tone: "accent" }]}
                format={formatToman}
              />
            ) : <p className="py-10 text-center text-sm text-fg-muted">داده‌ای نیست.</p>}
          </Card>
          <Card title="وضعیت سفارش‌ها">
            <Donut slices={byStatus.map((row) => ({ label: str(row, "label"), value: num(row, "count") }))} />
          </Card>
          <Card title="پرسودترین محصولات" className="lg:col-span-3">
            <BarList items={topRows.map((row) => ({ label: str(row, "title"), value: num(row, "profit") }))} format={formatToman} />
          </Card>
          {Object.keys(community).length > 0 && (
            <Card title="دیدگاه و امتیاز محصولات" className="lg:col-span-3">
              <div className="grid grid-cols-3 gap-3 text-center sm:grid-cols-3">
                <div><b className="block text-xl">{formatNumber(num(community, "reviews_total"))}</b><span className="text-xs text-fg-muted">دیدگاه منتشرشده</span></div>
                <div><b className="block text-xl">{num(community, "avg_rating") ? formatNumber(num(community, "avg_rating")) : "—"}</b><span className="text-xs text-fg-muted">میانگین امتیاز</span></div>
                <div><b className="block text-xl text-danger">{formatNumber(num(community, "low_rated"))}</b><span className="text-xs text-fg-muted">دیدگاه ۱ یا ۲ ستاره</span></div>
              </div>
            </Card>
          )}
          {Object.keys(community).length > 0 && <NegativePointsCard community={community} />}
        </div>
      </div>
    </div>
  );
}
