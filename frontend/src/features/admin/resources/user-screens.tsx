"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { notify } from "@/lib/api/client";
import { formatDateTime, formatNumber, formatToman } from "@/lib/format";
import { Card } from "@/features/admin/components/ui/card";
import { ConfirmButton } from "@/features/admin/components/ui/confirm-button";
import { DataTable, type Column } from "@/features/admin/components/ui/data-table";
import { FieldError } from "@/features/admin/components/ui/field-error";
import { FilterSelect } from "@/features/admin/components/ui/filter-select";
import { ListLink } from "@/features/admin/components/ui/list-link";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { StatCard } from "@/features/admin/components/ui/stat-card";
import { ResourceList } from "@/features/admin/components/forms/resource-list";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import { adminAction, adminGet, type Row } from "@/features/admin/lib/api";
import { useListParam } from "@/features/admin/lib/list-url";
import { bool, num, rows as rowsOf, str } from "@/features/admin/lib/row";
import { useServerErrors } from "@/features/admin/lib/use-server-errors";

const statusOptions = [{ value: "true", label: "فعال" }, { value: "false", label: "غیرفعال" }];
const buyerOptions = [{ value: "true", label: "خریدار" }, { value: "false", label: "بدون خرید" }];
const orderingOptions = [
  { value: "-date_joined", label: "جدیدترین عضو" }, { value: "-total_spent", label: "بیشترین خرید" },
  { value: "-orders_count", label: "بیشترین سفارش" }, { value: "-last_order_at", label: "آخرین خرید" },
];

const fullName = (row: Row): string => [str(row, "first_name"), str(row, "last_name")].filter(Boolean).join(" ") || "—";
const dateOrDash = (value: string): string => (value ? formatDateTime(value) : "—");
const activeBadge = (row: Row) => <ToneBadge tone={bool(row, "is_active") ? "success" : "neutral"}>{bool(row, "is_active") ? "فعال" : "غیرفعال"}</ToneBadge>;

function UsersSummary() {
  const [summary, setSummary] = useState<Row | null>(null);
  useEffect(() => {
    let active = true;
    void adminGet("users/summary/").then((r) => {
      if (active && r.ok) setSummary(r.data);
    });
    return () => {
      active = false;
    };
  }, []);
  if (!summary) return null;
  return (
    <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard label="کل کاربران" value={formatNumber(num(summary, "total"))} hint={`${formatNumber(num(summary, "inactive"))} غیرفعال`} />
      <StatCard label="خریداران" value={formatNumber(num(summary, "buyers"))} />
      <StatCard label="عضوهای ۳۰ روز اخیر" value={formatNumber(num(summary, "new"))} />
      <StatCard label="حساب‌های فعال" value={formatNumber(num(summary, "active"))} />
    </div>
  );
}

export function UsersScreen() {
  const router = useRouter();
  const [isActive, setIsActive] = useListParam("is_active");
  const [hasOrders, setHasOrders] = useListParam("has_orders");
  const [ordering, setOrdering] = useListParam("ordering");
  const columns: Column[] = [
    { key: "mobile", label: "موبایل", className: "font-mono text-left [direction:ltr]" },
    { key: "name", label: "نام", render: (r) => fullName(r) },
    { key: "orders_count", label: "سفارش‌ها", render: (r) => formatNumber(num(r, "orders_count")) },
    { key: "total_spent", label: "مجموع خرید", render: (r) => formatToman(num(r, "total_spent")) },
    { key: "last_order_at", label: "آخرین خرید", render: (r) => dateOrDash(str(r, "last_order_at")) },
    { key: "date_joined", label: "عضویت", render: (r) => dateOrDash(str(r, "date_joined")) },
    { key: "is_active", label: "وضعیت", render: activeBadge },
  ];
  return (
    <div>
      <PageHeader title="کاربران" description="مشتریان فروشگاه و مدیران پنل" />
      <UsersSummary />
      <ResourceList
        endpoint="users/"
        columns={columns}
        params={{ is_active: isActive || undefined, has_orders: hasOrders || undefined, ordering: ordering || undefined }}
        searchable
        onRowClick={(row) => router.push(`/admin/users/${str(row, "id")}`)}
        filters={
          <>
            <FilterSelect label="وضعیت حساب" value={isActive} options={statusOptions} onChange={setIsActive} />
            <FilterSelect label="خرید" value={hasOrders} options={buyerOptions} onChange={setHasOrders} />
            <FilterSelect label="مرتب‌سازی" value={ordering} options={orderingOptions} onChange={setOrdering} />
          </>
        }
      />
    </div>
  );
}

const PROFILE_FIELDS = ["first_name", "last_name", "email"] as const;
const PROFILE_LABELS: Record<(typeof PROFILE_FIELDS)[number], string> = { first_name: "نام", last_name: "نام خانوادگی", email: "ایمیل" };
const inputClass = "h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm outline-none transition-smooth focus:border-primary";

function ProfileCard({ user, onSaved }: { user: Row; onSaved: () => void }) {
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(PROFILE_FIELDS.map((key) => [key, str(user, key)])));
  const serverErrors = useServerErrors([...PROFILE_FIELDS, "is_active"]);
  const save = async (extra: Row = {}) => {
    const result = await adminAction("PATCH", `users/${str(user, "id")}/`, { ...values, ...extra });
    serverErrors.capture(result);
    if (result.ok) onSaved();
  };
  const isActive = bool(user, "is_active");
  return (
    <Card title="مشخصات" className="lg:col-span-2">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <span className="mb-1 block text-xs text-fg-muted">موبایل</span>
          <p className="flex h-11 items-center font-mono text-sm" dir="ltr">{str(user, "mobile") || str(user, "username")}</p>
        </div>
        {PROFILE_FIELDS.map((key) => (
          <div key={key}>
            <label htmlFor={`user-${key}`} className="mb-1 block text-xs text-fg-muted">{PROFILE_LABELS[key]}</label>
            <input
              id={`user-${key}`} dir={key === "email" ? "ltr" : undefined} value={values[key] ?? ""} className={inputClass}
              onChange={(event) => { setValues((current) => ({ ...current, [key]: event.target.value })); serverErrors.clear(key); }}
            />
            <FieldError message={serverErrors.of(key)} />
          </div>
        ))}
      </div>
      <FieldError message={serverErrors.of("is_active") ?? serverErrors.general} />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm">
          {activeBadge(user)}
          {bool(user, "is_superuser") && <ToneBadge tone="primary">مدیر کل</ToneBadge>}
        </div>
        <div className="flex items-center gap-2">
          {isActive ? (
            <ConfirmButton
              label="غیرفعال‌سازی حساب" title="غیرفعال‌سازی حساب" message="کاربر دیگر نمی‌تواند وارد حساب خود شود. هر زمان می‌توانید دوباره فعالش کنید."
              onConfirm={() => save({ is_active: false })}
            />
          ) : (
            <Button variant="soft" onClick={() => void save({ is_active: true })}>فعال‌سازی حساب</Button>
          )}
          <Button onClick={() => void save()}>ذخیره</Button>
        </div>
      </div>
    </Card>
  );
}

function UserStats({ user }: { user: Row }) {
  const stats: [string, string][] = [
    ["سفارش‌های موفق", formatNumber(num(user, "orders_count"))],
    ["مجموع خرید", formatToman(num(user, "total_spent"))],
    ["میانگین هر سفارش", formatToman(num(user, "average_order"))],
    ["آخرین خرید", dateOrDash(str(user, "last_order_at"))],
    ["عضویت", dateOrDash(str(user, "date_joined"))],
    ["آخرین ورود", dateOrDash(str(user, "last_login"))],
  ];
  return (
    <Card title="خلاصه فعالیت">
      <dl className="grid grid-cols-1 gap-3 text-sm">
        {stats.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-2"><dt className="text-fg-muted">{label}</dt><dd className="font-bold">{value}</dd></div>
        ))}
      </dl>
    </Card>
  );
}

export function UserDetail({ id }: { id: string }) {
  const router = useRouter();
  const [user, setUser] = useState<Row | null>(null);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let active = true;
    void adminGet(`users/${id}/`).then((r) => {
      if (!active) return;
      if (r.ok) setUser(r.data);
      else notify(r);
    });
    return () => {
      active = false;
    };
  }, [id, version]);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  if (!user) return <p className="text-sm text-fg-muted">در حال بارگذاری...</p>;
  const orderColumns: Column[] = [
    { key: "number", label: "شماره سفارش", className: "font-mono" },
    { key: "created_at", label: "تاریخ", render: (r) => dateOrDash(str(r, "created_at")) },
    { key: "total", label: "مبلغ", render: (r) => formatToman(num(r, "total")) },
    { key: "status_label", label: "وضعیت" },
  ];
  const addressColumns: Column[] = [
    { key: "title", label: "عنوان" }, { key: "receiver_name", label: "گیرنده" },
    { key: "receiver_mobile", label: "موبایل", className: "font-mono text-xs" },
    { key: "address", label: "نشانی", render: (r) => `${str(r, "province_name")}، ${str(r, "city_name")}، ${str(r, "address_line")}` },
  ];
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={fullName(user) === "—" ? str(user, "mobile") : fullName(user)} description={str(user, "mobile")} actions={<ListLink href="/admin/users" className="text-sm text-primary-ink">بازگشت به لیست</ListLink>} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ProfileCard key={`${id}-${version}`} user={user} onSaved={reload} />
        <UserStats user={user} />
      </div>
      <h2 className="font-bold">آخرین سفارش‌ها</h2>
      <DataTable columns={orderColumns} rows={rowsOf(user, "recent_orders")} onRowClick={(row) => router.push(`/admin/orders/${str(row, "id")}`)} />
      <h2 className="font-bold">آدرس‌ها</h2>
      <DataTable columns={addressColumns} rows={rowsOf(user, "addresses")} />
    </div>
  );
}
