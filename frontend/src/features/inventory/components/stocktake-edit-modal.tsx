"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/features/admin/components/ui/field-error";
import { Modal } from "@/features/admin/components/ui/modal";
import { adminAction, type Row } from "@/features/admin/lib/api";
import { str } from "@/features/admin/lib/row";
import { stocktakeEditSchema, type StocktakeEditValues } from "@/features/inventory/lib/schemas";
import { serverErrorText } from "@/features/inventory/lib/server-message";

const inputClass = "w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none transition-smooth focus:border-primary";

interface StocktakeEditModalProps {
  stocktake: Row;
  onClose: () => void;
  /** Receives the updated stocktake. */
  onSaved: (stocktake: Row) => void;
}

/** Edit the title and note of a stocktake; counts and stock are never touched here. */
export function StocktakeEditModal({ stocktake, onClose, onSaved }: StocktakeEditModalProps) {
  const { register, handleSubmit, setError, formState } = useForm<StocktakeEditValues>({
    resolver: zodResolver(stocktakeEditSchema),
    defaultValues: { title: str(stocktake, "title"), note: str(stocktake, "note") },
  });
  const onSubmit = handleSubmit(async (values) => {
    const result = await adminAction("PATCH", `inventory/stocktakes/${str(stocktake, "id")}/`, values);
    if (result.ok) {
      onSaved(result.data);
      return;
    }
    setError("root.server", { type: "server", message: serverErrorText(result.errors) });
  });
  return (
    <Modal open onClose={onClose} title={`ویرایش انبارگردانی ${str(stocktake, "number")}`}>
      <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-4">
        <div>
          <label htmlFor="stocktake-edit-title" className="mb-1 block text-sm font-medium">عنوان</label>
          <input id="stocktake-edit-title" {...register("title")} className={inputClass} />
          <FieldError message={formState.errors.title?.message} />
        </div>
        <div>
          <label htmlFor="stocktake-edit-note" className="mb-1 block text-sm font-medium">توضیحات</label>
          <textarea id="stocktake-edit-note" rows={3} {...register("note")} className={inputClass} />
          <FieldError message={formState.errors.note?.message} />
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
