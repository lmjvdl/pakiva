"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Modal } from "@/features/admin/components/ui/modal";
import { fieldClass } from "@/features/community/lib/field-class";

interface TextActionModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  label: string;
  submitLabel: string;
  /** Empty text is rejected when true (e.g. a rejection reason). */
  required?: boolean;
  initial?: string;
  maxLength?: number;
  /** Resolves true when the action succeeded (the modal then closes). */
  onSubmit: (text: string) => Promise<boolean>;
}

/** Dialog collecting one piece of text (rejection reason, public reply, official answer). */
export function TextActionModal({ open, onClose, title, label, submitLabel, required = true, initial = "", maxLength = 1000, onSubmit }: TextActionModalProps) {
  const schema = z.object({ text: required ? z.string().trim().min(1, "این فیلد الزامی است.").max(maxLength) : z.string().trim().max(maxLength) });
  const { register, handleSubmit, formState } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { text: initial } });

  const submit = handleSubmit(async ({ text }) => {
    if (await onSubmit(text)) onClose();
  });

  return (
    <Modal open={open} onClose={onClose} title={title}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-3">
        <label htmlFor="text-action" className="text-xs text-fg-muted">{label}</label>
        <textarea id="text-action" rows={5} maxLength={maxLength} {...register("text")} className={fieldClass} />
        {formState.errors.text && <p role="alert" className="text-xs text-danger">{formState.errors.text.message}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>انصراف</Button>
          <Button type="submit" disabled={formState.isSubmitting}>{submitLabel}</Button>
        </div>
      </form>
    </Modal>
  );
}
