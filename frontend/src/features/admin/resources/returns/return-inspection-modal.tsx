"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Modal } from "@/features/admin/components/ui/modal";
import { adminAction, type Row } from "@/features/admin/lib/api";
import { num, rows as rowsOf, str } from "@/features/admin/lib/row";
import { fieldClass } from "@/features/community/lib/field-class";
import { formatNumber } from "@/lib/format";

const count = z.string().regex(/^\d+$/, "عدد صحیح وارد کنید.");
const schema = z.object({
  response: z.string().trim().max(1000),
  items: z.array(z.object({ id: z.number(), quantity: z.number(), title: z.string(), accepted: count, restock: count, note: z.string().trim().max(300) })),
}).superRefine((values, context) => {
  values.items.forEach((item, index) => {
    if (Number(item.accepted) > item.quantity) context.addIssue({ code: "custom", path: ["items", index, "accepted"], message: "بیشتر از تعداد درخواستی است." });
    if (Number(item.restock) > Number(item.accepted)) context.addIssue({ code: "custom", path: ["items", index, "restock"], message: "بیشتر از تعداد پذیرفته‌شده است." });
  });
  if (values.items.every((item) => Number(item.accepted) === 0) && !values.response) {
    context.addIssue({ code: "custom", path: ["response"], message: "اگر هیچ کالایی پذیرفته نمی‌شود، دلیل را برای مشتری بنویسید." });
  }
});
type Values = z.infer<typeof schema>;

function InspectionForm({ request, onSaved }: { request: Row; onSaved: () => void }) {
  const { register, control, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      response: "",
      items: rowsOf(request, "items").map((item) => ({ id: num(item, "id"), quantity: num(item, "quantity"), title: str(item, "title"), accepted: String(num(item, "quantity")), restock: String(num(item, "quantity")), note: "" })),
    },
  });
  const { fields } = useFieldArray({ control, name: "items" });
  const onSubmit = handleSubmit(async (values) => {
    const items = values.items.map((item) => ({ id: item.id, accepted_quantity: Number(item.accepted), restock_quantity: Number(item.restock), note: item.note }));
    const result = await adminAction("POST", `returns/requests/${str(request, "id")}/receive/`, { items, response: values.response });
    if (result.ok) onSaved();
  });
  const errors = formState.errors;
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <p className="text-xs text-fg-muted">کالای رسیده را بازرسی کنید: چند عدد پذیرفته می‌شود و چند عدد سالم به انبار برمی‌گردد. کالای آسیب‌دیده را در «بازگشت به انبار» نیاورید؛ زیان آن در گزارش سود دیده می‌شود.</p>
      {fields.map((field, index) => (
        <fieldset key={field.id} className="grid grid-cols-2 gap-3 rounded-xl border border-border p-3">
          <legend className="px-1 text-sm font-medium">{field.title} <span className="text-xs text-fg-muted">(درخواستی: {formatNumber(field.quantity)})</span></legend>
          <label className="flex flex-col gap-1 text-xs text-fg-muted">پذیرفته‌شده
            <input inputMode="numeric" {...register(`items.${index}.accepted`)} className={fieldClass} />
            {errors.items?.[index]?.accepted && <span role="alert" className="text-danger">{errors.items[index].accepted.message}</span>}
          </label>
          <label className="flex flex-col gap-1 text-xs text-fg-muted">بازگشت به انبار (سالم)
            <input inputMode="numeric" {...register(`items.${index}.restock`)} className={fieldClass} />
            {errors.items?.[index]?.restock && <span role="alert" className="text-danger">{errors.items[index].restock.message}</span>}
          </label>
          <label className="col-span-2 flex flex-col gap-1 text-xs text-fg-muted">یادداشت بازرسی (برای مشتری نمایش داده می‌شود)
            <input {...register(`items.${index}.note`)} className={fieldClass} />
          </label>
        </fieldset>
      ))}
      <label className="flex flex-col gap-1 text-xs text-fg-muted">پیام به مشتری (اختیاری؛ در صورت رد کامل الزامی)
        <textarea rows={3} {...register("response")} className={fieldClass} />
        {errors.response && <span role="alert" className="text-danger">{errors.response.message}</span>}
      </label>
      <Button type="submit" disabled={formState.isSubmitting} className="self-start">ثبت بازرسی</Button>
    </form>
  );
}

export function ReturnInspectionModal({ request, open, onClose, onSaved }: { request: Row; open: boolean; onClose: () => void; onSaved: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="دریافت و بازرسی کالا" wide>
      {open && <InspectionForm request={request} onSaved={onSaved} />}
    </Modal>
  );
}
