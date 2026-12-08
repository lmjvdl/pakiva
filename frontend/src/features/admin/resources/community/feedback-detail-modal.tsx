"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Modal } from "@/features/admin/components/ui/modal";
import { adminAction, type Row } from "@/features/admin/lib/api";
import { record, str } from "@/features/admin/lib/row";
import { feedbackStatusOptions } from "@/features/admin/resources/community/feedback-screen";
import { fieldClass } from "@/features/community/lib/field-class";
import { formatDateTime } from "@/lib/format";

const schema = z.object({
  status: z.enum(["new", "reviewing", "resolved", "archived"]),
  admin_note: z.string().trim().max(1000),
  response: z.string().trim().max(1000),
});
type Values = z.infer<typeof schema>;

function DetailForm({ row, onSaved }: { row: Row; onSaved: () => void }) {
  const { register, control, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { status: schema.shape.status.catch("new").parse(str(row, "status")), admin_note: str(row, "admin_note"), response: str(row, "response") },
  });
  const onSubmit = handleSubmit(async (values) => {
    const result = await adminAction("PATCH", `community/feedback/${str(row, "id")}/manage/`, values);
    if (result.ok) onSaved();
  });
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div className="rounded-xl bg-surface-sunken p-3 text-sm">
        <p className="mb-1 text-xs text-fg-muted">
          {str(row, "kind_label")} · {str(row, "topic_label")} · {formatDateTime(str(row, "created_at"))}
          {str(row, "satisfaction") && ` · رضایت: ${str(row, "satisfaction")} از ۵`}
        </p>
        <p className="leading-7 whitespace-pre-line">{str(row, "message")}</p>
        <p className="mt-2 text-xs text-fg-muted">
          {[str(row, "name"), str(row, "mobile"), str(row, "email"), str(record(row, "user"), "mobile") && "کاربر ثبت‌نام‌شده"].filter(Boolean).join(" · ") || "بدون اطلاعات تماس"}
        </p>
      </div>
      <label className="flex flex-col gap-1 text-xs text-fg-muted">وضعیت
        <Controller control={control} name="status" render={({ field }) => <Select label="وضعیت" value={field.value} onChange={field.onChange} options={feedbackStatusOptions} />} />
      </label>
      <label className="flex flex-col gap-1 text-xs text-fg-muted">یادداشت داخلی (فقط تیم)
        <textarea rows={3} {...register("admin_note")} className={fieldClass} />
      </label>
      <label className="flex flex-col gap-1 text-xs text-fg-muted">پاسخ عمومی به فرستنده (در حساب کاربری او نمایش داده و پیامک اطلاع‌رسانی می‌شود)
        <textarea rows={4} {...register("response")} className={fieldClass} />
      </label>
      {formState.errors.response && <p role="alert" className="text-xs text-danger">{formState.errors.response.message}</p>}
      <Button type="submit" disabled={formState.isSubmitting} className="self-start">ذخیره</Button>
    </form>
  );
}

export function FeedbackDetailModal({ row, onClose, onSaved }: { row: Row | null; onClose: () => void; onSaved: () => void }) {
  return (
    <Modal open={row !== null} onClose={onClose} title="جزئیات پیام" wide>
      {row && <DetailForm key={str(row, "id")} row={row} onSaved={onSaved} />}
    </Modal>
  );
}
