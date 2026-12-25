"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { PasteZone } from "@/components/ui/paste-zone";
import { variantLabel } from "@/lib/variant-label";
import { notify } from "@/lib/api/client";
import { formatDateTime, formatNumber, formatToman } from "@/lib/format";
import { ResourceForm } from "@/features/admin/components/forms/resource-form";
import { ResourceList } from "@/features/admin/components/forms/resource-list";
import { Card } from "@/features/admin/components/ui/card";
import type { Column } from "@/features/admin/components/ui/data-table";
import { DataTable } from "@/features/admin/components/ui/data-table";
import { FieldError } from "@/features/admin/components/ui/field-error";
import { Select } from "@/components/ui/select";
import { CancellationRefundCard } from "@/features/admin/resources/orders/cancellation-refund-card";
import { FilterSelect } from "@/features/admin/components/ui/filter-select";
import { ListLink } from "@/features/admin/components/ui/list-link";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { ToneBadge, type Tone } from "@/features/admin/components/ui/tone-badge";
import { adminAction, adminGet, downloadUrl, type Row } from "@/features/admin/lib/api";
import type { FieldDef } from "@/features/admin/lib/fields";
import { useCan } from "@/features/admin/lib/access-context";
import { PERMISSIONS } from "@/features/admin/lib/permissions";
import { listHref, useListParam } from "@/features/admin/lib/list-url";
import { bool, num, rows as rowsOf, str } from "@/features/admin/lib/row";
import { useLiveVersion } from "@/features/admin/lib/realtime/use-live-version";
import { useServerErrors } from "@/features/admin/lib/use-server-errors";

const statusOptions = [
  { value: "pending_payment", label: "در انتظار پرداخت" }, { value: "paid", label: "پرداخت‌شده" }, { value: "processing", label: "در حال پردازش" }, { value: "packing", label: "در حال بسته‌بندی" },
  { value: "shipped", label: "ارسال‌شده" }, { value: "delivered", label: "تحویل‌شده" }, { value: "cancelled", label: "لغو‌شده" },
];
const refundOptions = [{ value: "pending", label: "در انتظار بازپرداخت" }, { value: "refunded", label: "بازپرداخت‌شده" }];
const PICKUP_STATUSES = new Set(["pending_payment", "paid", "delivered", "cancelled"]);
const statusTone: Record<string, Tone> = { pending_payment: "warning", paid: "success", processing: "primary", packing: "primary", shipped: "primary", delivered: "success", cancelled: "danger" };

export function OrdersScreen() {
  const router = useRouter();
  const [status, setStatus] = useListParam("status");
  const [refund, setRefund] = useListParam("refund");
  const columns: Column[] = [
    { key: "number", label: "شماره سفارش", className: "font-mono" },
    { key: "customer_mobile", label: "مشتری", className: "font-mono text-xs" },
    { key: "created_at", label: "تاریخ", render: (r) => formatDateTime(str(r, "created_at")) },
    { key: "total", label: "مبلغ کل", render: (r) => formatToman(num(r, "total")) },
    { key: "status", label: "وضعیت", render: (r) => <ToneBadge tone={statusTone[str(r, "status")] ?? "neutral"}>{str(r, "status_label")}</ToneBadge> },
  ];
  return (
    <div>
      <PageHeader title="سفارش‌ها" />
      <ResourceList
        endpoint="orders/orders/"
        columns={columns}
        params={{ status: status || undefined, cancellation__refund_status: refund || undefined }}
        searchable
        onRowClick={(row) => router.push(`/admin/orders/${str(row, "id")}`)}
        filters={
          <>
            <FilterSelect label="وضعیت" value={status} options={statusOptions} onChange={setStatus} />
            <FilterSelect label="بازپرداخت لغوی‌ها" value={refund} options={refundOptions} onChange={setRefund} />
          </>
        }
      />
    </div>
  );
}

const ORDER_STATUS_FIELDS = ["status", "tracking_code"];
const TICKET_REPLY_FIELDS = ["body", "internal", "attachments"];

export function OrderDetail({ id }: { id: string }) {
  const showsCost = useCan()(PERMISSIONS.costView);
  const router = useRouter();
  const [order, setOrder] = useState<Row | null>(null);
  const [status, setStatus] = useState("");
  const [tracking, setTracking] = useState("");
  const serverErrors = useServerErrors(ORDER_STATUS_FIELDS);
  const { capture } = serverErrors;

  useEffect(() => {
    let active = true;
    void adminGet(`orders/orders/${id}/`).then((r) => {
      if (!active) return;
      if (!r.ok) return notify(r);
      setOrder(r.data);
      setStatus(str(r.data, "status"));
      setTracking(str(r.data, "tracking_code"));
    });
    return () => {
      active = false;
    };
  }, [id]);

  const save = useCallback(async () => {
    const result = await adminAction("PATCH", `orders/orders/${id}/status/`, { status, ...(status === "shipped" ? { tracking_code: tracking } : {}) });
    capture(result);
    if (result.ok) router.push(listHref("/admin/orders"));
  }, [id, status, tracking, capture, router]);

  if (!order) return <p className="text-sm text-fg-muted">در حال بارگذاری...</p>;
  const isPickup = bool(order, "shipping_is_pickup");
  const items = rowsOf(order, "items");
  const returns = rowsOf(order, "returns");
  const lineProfit = (row: Row) => (num(row, "unit_price") - num(row, "cost_price")) * num(row, "quantity");
  const totalProfit = items.reduce((sum, row) => sum + lineProfit(row), 0);
  const columns: Column[] = [
    { key: "title", label: "محصول", render: (r) => [str(r, "title"), variantLabel(str(r, "option_name"), str(r, "color_name"))].filter(Boolean).join(" — ") }, { key: "quantity", label: "تعداد", render: (r) => formatNumber(num(r, "quantity")) },
    { key: "unit_price", label: "قیمت واحد", render: (r) => formatToman(num(r, "unit_price")) },
    ...(showsCost
      ? [
          { key: "cost_price", label: "قیمت خرید", render: (r: Row) => formatToman(num(r, "cost_price")) },
          { key: "profit", label: "سود", render: (r: Row) => formatToman(lineProfit(r)) },
        ]
      : []),
  ];
  const input = "h-11 rounded-xl border border-border bg-surface px-3 text-sm outline-none focus:border-primary";
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={`سفارش ${str(order, "number")}`} description={formatDateTime(str(order, "created_at"))} actions={<ListLink href="/admin/orders" className="text-sm text-primary-ink">بازگشت به لیست</ListLink>} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="وضعیت سفارش" className="lg:col-span-1">
          <div className="flex flex-col gap-3">
            <div>
              <Select label="وضعیت" value={status} onChange={(next) => { setStatus(next); serverErrors.clear("status"); }} options={isPickup ? statusOptions.filter((option) => PICKUP_STATUSES.has(option.value)) : statusOptions} invalid={Boolean(serverErrors.of("status"))} />
              <FieldError message={serverErrors.of("status") ?? serverErrors.general} />
            </div>
            {status === "shipped" && (
            <div>
              <input aria-label="کد رهگیری" dir="ltr" value={tracking} onChange={(e) => { setTracking(e.target.value); serverErrors.clear("tracking_code"); }} placeholder="کد رهگیری مرسوله" className={`${input} w-full`} />
              <FieldError message={serverErrors.of("tracking_code")} />
            </div>
            )}
            <Button onClick={save}>ذخیره</Button>
            <a href={`/admin/print/order/${id}`} target="_blank" rel="noopener noreferrer" className="text-center text-sm text-primary-ink">چاپ فاکتور سفارش</a>
            {order.has_shipment === true && (
              <a href={downloadUrl(`shipping/shipments/${id}/label/`, {})} target="_blank" rel="noopener noreferrer" className="text-center text-sm text-primary-ink">
                چاپ برچسب پستی پستکس
              </a>
            )}
            <p className="text-xs text-fg-muted">کد رهگیری فقط هنگام تغییر وضعیت به «ارسال‌شده» ثبت می‌شود و با پیامک برای مشتری فرستاده می‌شود. گذارهای نامجاز را سیستم رد می‌کند.</p>
          </div>
        </Card>
        <Card title="مشتری و آدرس" className="lg:col-span-2">
          <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
            <div><dt className="text-xs text-fg-muted">موبایل حساب</dt><dd className="font-mono">{str(order, "customer_mobile")}</dd></div>
            <div><dt className="text-xs text-fg-muted">گیرنده</dt><dd>{str(order, "receiver_name")} — <span className="font-mono">{str(order, "receiver_mobile")}</span></dd></div>
            <div className="sm:col-span-2"><dt className="text-xs text-fg-muted">نشانی</dt><dd>{str(order, "province")}، {str(order, "city")}، {str(order, "address_line")} — کد پستی <span className="font-mono">{str(order, "postal_code")}</span></dd></div>
          </dl>
        </Card>
      </div>
      {order.cancellation ? <CancellationRefundCard orderId={id} order={order} onChanged={setOrder} /> : null}
      <DataTable columns={columns} rows={items} />
      {returns.length > 0 && (
        <Card title="مرجوعی‌های این سفارش">
          <ul className="flex flex-col gap-2 text-sm">
            {returns.map((row) => (
              <li key={num(row, "id")}>
                <Link href={`/admin/returns/${num(row, "id")}`} className="flex items-center justify-between gap-3 rounded-xl border border-border p-2 hover:bg-surface-sunken">
                  <span className="font-mono">{str(row, "number")}</span>
                  <span className="text-xs text-fg-muted">{formatDateTime(str(row, "created_at"))}</span>
                  <ToneBadge tone={str(row, "status") === "refunded" ? "success" : str(row, "status") === "rejected" ? "danger" : "primary"}>{str(row, "status_label")}</ToneBadge>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Card>
        <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-5">
          {[
            ["جمع کالاها", formatToman(num(order, "items_total"))], ["بیمه", formatToman(num(order, "insurance_total"))],
            [`ارسال (${str(order, "shipping_provider")})`, bool(order, "shipping_pay_on_delivery") ? "کرایه در مقصد، پرداخت مشتری به پیک" : formatToman(num(order, "shipping_cost"))],
            ["مبلغ کل", formatToman(num(order, "total"))], ...(showsCost ? [["سود ناخالص", formatToman(totalProfit)]] : []),
          ].map(([label, value]) => (
            <div key={label}><dt className="text-xs text-fg-muted">{label}</dt><dd className="font-bold">{value}</dd></div>
          ))}
        </dl>
      </Card>
    </div>
  );
}

const priorityOptions = [{ value: "low", label: "کم" }, { value: "normal", label: "متوسط" }, { value: "high", label: "زیاد" }, { value: "urgent", label: "فوری" }];
const ticketStatusOptions = [{ value: "open", label: "باز" }, { value: "answered", label: "پاسخ داده شد" }, { value: "customer_reply", label: "پاسخ مشتری" }, { value: "closed", label: "بسته" }];
const ticketTone: Record<string, Tone> = { open: "warning", answered: "success", customer_reply: "primary", closed: "neutral" };

export function TicketsScreen() {
  const router = useRouter();
  const [status, setStatus] = useListParam("status");
  const [priority, setPriority] = useListParam("priority");
  const [overdue, setOverdue] = useListParam("overdue");
  const columns: Column[] = [
    { key: "number", label: "شماره", className: "font-mono text-xs" },
    { key: "subject", label: "موضوع", render: (r) => <span className="font-medium">{str(r, "subject")}</span> },
    { key: "customer_mobile", label: "مشتری", className: "font-mono text-xs" },
    { key: "department", label: "دپارتمان" },
    { key: "priority", label: "اولویت", render: (r) => <ToneBadge tone={str(r, "priority") === "urgent" ? "danger" : str(r, "priority") === "high" ? "warning" : "neutral"}>{str(r, "priority_label")}</ToneBadge> },
    { key: "status", label: "وضعیت", render: (r) => <ToneBadge tone={ticketTone[str(r, "status")] ?? "neutral"}>{str(r, "status_label")}</ToneBadge> },
    { key: "is_overdue", label: "SLA", render: (r) => (r.is_overdue === true ? <ToneBadge tone="danger">خارج از SLA</ToneBadge> : "—") },
    { key: "last_activity_at", label: "آخرین فعالیت", render: (r) => formatDateTime(str(r, "last_activity_at")) },
  ];
  return (
    <div>
      <PageHeader title="تیکت‌های پشتیبانی" />
      <ResourceList
        endpoint="support/tickets/"
        columns={columns}
        params={{ status: status || undefined, priority: priority || undefined, overdue: overdue ? "true" : undefined }}
        searchable
        onRowClick={(row) => router.push(`/admin/tickets/${str(row, "id")}`)}
        filters={
          <>
            <FilterSelect label="وضعیت" value={status} options={ticketStatusOptions} onChange={setStatus} />
            <FilterSelect label="اولویت" value={priority} options={priorityOptions} onChange={setPriority} />
            <label className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" checked={overdue === "true"} onChange={(e) => setOverdue(e.target.checked ? "true" : "")} className="size-4 accent-primary" />فقط خارج از SLA</label>
          </>
        }
      />
    </div>
  );
}

const manageFields: FieldDef[] = [
  { name: "priority", label: "اولویت", kind: "select", required: true, options: priorityOptions },
  { name: "department", label: "دپارتمان", kind: "select", required: true, optionsFrom: { path: "support/departments/", labelKey: "name" } },
  { name: "assigned_to", label: "ارجاع به", kind: "select", optionsFrom: { path: "support/tickets/assignees/", labelKey: "name" } },
];

export function TicketDetail({ id }: { id: string }) {
  const [ticket, setTicket] = useState<Row | null>(null);
  const [version, setVersion] = useState(0);
  const live = useLiveVersion("/admin/tickets");
  const [body, setBody] = useState("");
  const [internal, setInternal] = useState(false);
  const [sending, setSending] = useState(false);
  const replyErrors = useServerErrors(TICKET_REPLY_FIELDS);

  useEffect(() => {
    let active = true;
    void adminGet(`support/tickets/${id}/`).then((r) => active && (r.ok ? setTicket(r.data) : notify(r)));
    return () => {
      active = false;
    };
  }, [id, version, live]);

  const reload = () => setVersion((v) => v + 1);
  const send = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (body.trim().length < 2) return;
    const form = new FormData();
    form.set("body", body);
    form.set("internal", String(internal));
    for (const file of new FormData(event.currentTarget).getAll("attachments")) if (file instanceof File && file.size > 0) form.append("attachments", file);
    setSending(true);
    const result = await adminAction("POST", `support/tickets/${id}/reply/`, form);
    setSending(false);
    replyErrors.capture(result);
    if (result.ok) {
      setBody("");
      event.currentTarget.reset();
      reload();
    }
  };
  const toggleClosed = async () => {
    const closed = str(ticket ?? {}, "status") === "closed";
    const result = await adminAction("PATCH", `support/tickets/${id}/manage/`, { status: closed ? "open" : "closed" });
    if (result.ok) reload();
  };

  if (!ticket) return <p className="text-sm text-fg-muted">در حال بارگذاری...</p>;
  const messages = rowsOf(ticket, "messages");
  const closed = str(ticket, "status") === "closed";
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={str(ticket, "subject")} description={`${str(ticket, "number")} — ${str(ticket, "customer_mobile")} — ${str(ticket, "department")}`} actions={<ListLink href="/admin/tickets" className="text-sm text-primary-ink">بازگشت به لیست</ListLink>} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-3 lg:col-span-2">
          {messages.map((message) => {
            const staff = message.is_staff === true, note = message.is_internal === true;
            return (
              <div key={num(message, "id")} className={staff ? "flex justify-end" : "flex justify-start"}>
                <div className={`max-w-[88%] rounded-2xl p-3 text-sm ${note ? "border border-dashed border-warning bg-warning/10" : staff ? "bg-primary-soft" : "border border-border bg-surface-raised"}`}>
                  <p className="mb-1 text-xs font-medium text-fg-muted">{note ? "یادداشت داخلی (برای مشتری نمایش داده نمی‌شود)" : staff ? "پشتیبان" : "مشتری"}</p>
                  <p className="leading-7 whitespace-pre-line">{str(message, "body")}</p>
                  {rowsOf(message, "attachments").map((file) => <a key={num(file, "id")} href={`/bff-admin/support/attachments/${num(file, "id")}/`} target="_blank" rel="noopener noreferrer" className="mt-1 block text-xs text-primary-ink">{str(file, "original_name")}</a>)}
                  <time className="mt-1 block text-[0.7rem] text-fg-muted">{formatDateTime(str(message, "created_at"))}</time>
                </div>
              </div>
            );
          })}
          <form onSubmit={send} className="rounded-card border border-border bg-surface-raised p-3">
            <textarea value={body} onChange={(e) => { setBody(e.target.value); replyErrors.clear("body"); }} rows={4} aria-label="پاسخ" placeholder={internal ? "یادداشت داخلی..." : "پاسخ به مشتری..."} className="w-full rounded-xl border border-border bg-surface p-3 text-sm outline-none focus:border-primary" />
            <FieldError message={replyErrors.of("body") ?? replyErrors.general} />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-4 text-sm">
                <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} className="size-4 accent-primary" />یادداشت داخلی</label>
                <div>
                  <PasteZone><input name="attachments" type="file" multiple accept="image/png,image/jpeg,image/webp,application/pdf" onChange={() => replyErrors.clear("attachments")} className="max-w-48 text-xs" /></PasteZone>
                  <FieldError message={replyErrors.of("attachments")} />
                </div>
              </div>
              <Button type="submit" disabled={sending}>{internal ? "ثبت یادداشت" : "ارسال پاسخ"}</Button>
            </div>
          </form>
        </div>
        <div className="flex flex-col gap-4">
          <Card title="وضعیت">
            <div className="flex flex-col gap-3 text-sm">
              <div className="flex items-center justify-between"><span className="text-fg-muted">وضعیت</span><ToneBadge tone={ticketTone[str(ticket, "status")] ?? "neutral"}>{str(ticket, "status_label")}</ToneBadge></div>
              {ticket.sla_due_at ? <div className="flex items-center justify-between"><span className="text-fg-muted">مهلت پاسخ</span><span className={ticket.is_overdue === true ? "font-bold text-danger" : ""}>{formatDateTime(str(ticket, "sla_due_at"))}</span></div> : null}
              {ticket.rating !== null && ticket.rating !== undefined ? <div className="flex items-center justify-between"><span className="text-fg-muted">امتیاز مشتری</span><span>{formatNumber(num(ticket, "rating"))} از ۵</span></div> : null}
              <Button variant="soft" onClick={toggleClosed}>{closed ? "بازگشایی تیکت" : "بستن تیکت"}</Button>
            </div>
          </Card>
          <Card title="مدیریت">
            <ResourceForm key={`${str(ticket, "priority")}-${str(ticket, "department_id")}-${str(ticket, "assigned_to")}`} fields={manageFields} endpoint="support/tickets/" row={null} defaults={{ ...ticket, department: ticket.department_id }} submit={{ method: "PATCH", path: `support/tickets/${id}/manage/` }} onSaved={reload} />
          </Card>
        </div>
      </div>
    </div>
  );
}
