"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { NumericInput } from "@/components/ui/numeric-input";
import { FieldError } from "@/features/admin/components/ui/field-error";
import { Modal } from "@/features/admin/components/ui/modal";
import { adminAction, type Row } from "@/features/admin/lib/api";
import { num, str } from "@/features/admin/lib/row";
import { reorderSchema, type ReorderValues } from "@/features/inventory/lib/schemas";
import { serverErrorText } from "@/features/inventory/lib/server-message";

interface ReorderLevelModalProps {
  product: Row;
  onClose: () => void;
  onSaved: () => void;
}

/** Set the stock level at which the product is flagged (and an alert is sent). */
export function ReorderLevelModal({ product, onClose, onSaved }: ReorderLevelModalProps) {
  const { control, handleSubmit, setValue, setError, formState } = useForm<ReorderValues>({
    resolver: zodResolver(reorderSchema),
    defaultValues: { reorder_level: String(num(product, "reorder_level")) },
  });
  const level = useWatch({ control, name: "reorder_level" });
  const onSubmit = handleSubmit(async (values) => {
    const result = await adminAction("POST", "inventory/stock/reorder-level/", { product: Number(str(product, "id")), reorder_level: Number(values.reorder_level) });
    if (result.ok) {
      onSaved();
      return;
    }
    setError("root.server", { type: "server", message: serverErrorText(result.errors) });
  });
  return (
    <Modal open onClose={onClose} title={`حد سفارش — ${str(product, "title")}`}>
      <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-4">
        <div>
          <label htmlFor="reorder-level" className="mb-1 block text-sm font-medium">هشدار وقتی موجودی به این عدد یا کمتر رسید</label>
          <NumericInput
            id="reorder-level" value={level} onValueChange={(next) => setValue("reorder_level", next, { shouldValidate: formState.isSubmitted })}
            className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none transition-smooth focus:border-primary"
          />
          <FieldError message={formState.errors.reorder_level?.message} />
          <p className="mt-1 text-xs text-fg-muted">عدد صفر یعنی از مقدار پیش‌فرض کل فروشگاه ({num(product, "low_level")}) استفاده شود.</p>
        </div>
        <FieldError message={formState.errors.root?.server?.message} />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>انصراف</Button>
          <Button type="submit" disabled={formState.isSubmitting}>ذخیره</Button>
        </div>
      </form>
    </Modal>
  );
}
