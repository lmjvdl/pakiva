import { ReturnDetailActions } from "@/features/returns/components/return-detail-actions";
import { variantLabel } from "@/lib/variant-label";
import { ReturnStatusBadge } from "@/features/returns/components/return-status-badge";
import { ReturnTimeline } from "@/features/returns/components/return-timeline";
import { photoHref } from "@/features/returns/lib/photo";
import type { ReturnRequest } from "@/features/returns/schemas";
import { formatDateTime, formatNumber, formatToman } from "@/lib/format";

function RefundSummary({ request }: { request: ReturnRequest }) {
  const rows: [string, string][] = [
    ["بهای کالاهای پذیرفته‌شده", formatToman(request.items_refund)],
    ...(request.shipping_refund ? [["هزینه‌ی ارسال", formatToman(request.shipping_refund)] as [string, string]] : []),
    ...(request.adjustment ? [[request.adjustment_note || "تعدیل", formatToman(request.adjustment)] as [string, string]] : []),
  ];
  return (
    <section className="flex flex-col gap-2 rounded-card border border-border bg-surface-raised p-4 text-sm">
      <h2 className="font-bold">مبلغ بازپرداخت</h2>
      {rows.map(([label, value]) => <p key={label} className="flex justify-between gap-3"><span className="text-fg-muted">{label}</span><span>{value}</span></p>)}
      <p className="flex justify-between gap-3 border-t border-border pt-2 font-bold"><span>{request.status === "refunded" ? "بازگردانده شد" : "قابل بازپرداخت"}</span><span>{formatToman(request.refund_amount)}</span></p>
      {request.refund_reference && <p className="text-xs text-fg-muted">کد پیگیری واریز: <b dir="ltr">{request.refund_reference}</b></p>}
    </section>
  );
}

/** Customer view of one return request. */
export function ReturnDetail({ request }: { request: ReturnRequest }) {
  const hasRefund = request.status === "received" || request.status === "refunded";
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span>شماره درخواست: <b dir="ltr">{request.number}</b></span>
        <ReturnStatusBadge status={request.status} label={request.status_label} />
      </div>
      <p className="text-xs text-fg-muted">سفارش <b dir="ltr">{request.order_number}</b> · {formatDateTime(request.created_at)}</p>
      {request.admin_response && <p className="rounded-card bg-primary-soft p-3 text-sm leading-7 text-primary-ink whitespace-pre-line">{request.admin_response}</p>}
      {request.instructions && (
        <section className="rounded-card border border-primary p-4 text-sm">
          <h2 className="mb-1 font-bold">نحوه‌ی ارسال کالا</h2>
          <p className="leading-7 whitespace-pre-line">{request.instructions}</p>
        </section>
      )}
      <ReturnTimeline timeline={request.timeline} />
      <ul className="divide-y divide-border rounded-card border border-border bg-surface-raised">
        {request.items.map((item) => (
          <li key={item.id} className="flex flex-col gap-1 p-3 text-sm">
            <span className="flex items-center justify-between gap-3">
              <span className="truncate font-medium">{[item.title, variantLabel(item.option_name, item.color_name)].filter(Boolean).join(" — ")}</span>
              <span className="shrink-0 text-fg-muted">{formatNumber(item.quantity)} عدد</span>
            </span>
            <span className="text-xs text-fg-muted">دلیل: {item.reason_title}{item.note && ` — ${item.note}`}</span>
            {item.accepted_quantity !== null && <span className="text-xs">پذیرفته‌شده پس از بازرسی: <b>{formatNumber(item.accepted_quantity)}</b> عدد{item.inspection_note && ` — ${item.inspection_note}`}</span>}
          </li>
        ))}
      </ul>
      {request.photos.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {request.photos.map((photo) => (
            <li key={photo.id}>
              <a href={photoHref(photo.url)} target="_blank" rel="noopener noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element -- authenticated same-origin image, not optimizable by next/image */}
                <img src={photoHref(photo.url)} alt={photo.original_name} className="size-20 rounded-xl border border-border object-cover" />
              </a>
            </li>
          ))}
        </ul>
      )}
      {hasRefund && <RefundSummary request={request} />}
      <ReturnDetailActions request={request} />
    </div>
  );
}
