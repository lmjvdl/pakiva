"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { PasteZone } from "@/components/ui/paste-zone";
import { Select } from "@/components/ui/select";
import { attachedFiles } from "@/lib/form-files";
import { notify, requestJson } from "@/lib/api/client";
import { priorityOptions, strings } from "@/lib/strings";
import {
  newTicketSchema, ticketDetailSchema, type Department, type NewTicketInput, type NewTicketValues,
} from "@/features/tickets/schemas";

const fieldClass =
  "w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none transition-smooth focus:border-primary";

/** New ticket form (RHF + zod, multipart upload). */
export function NewTicketForm({ departments }: { departments: Department[] }) {
  const router = useRouter();
  const { register, control, handleSubmit, formState } = useForm<NewTicketInput, unknown, NewTicketValues>({
    resolver: zodResolver(newTicketSchema),
    defaultValues: { department: String(departments[0]?.id ?? ""), priority: "normal", subject: "", body: "", order_number: "" },
  });
  const errors = formState.errors;

  const onSubmit = handleSubmit(async (values, event) => {
    const form = new FormData();
    for (const [key, value] of Object.entries(values)) if (value) form.set(key, value);
    for (const file of attachedFiles(event)) form.append("attachments", file);
    const result = await requestJson({ method: "POST", path: "/support/tickets/", body: form, schema: ticketDetailSchema });
    notify(result);
    if (result.ok) router.replace(`/tickets/${result.data.number}`);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="department" className="mb-1 block text-xs text-fg-muted">{strings.department}</label>
        <Controller control={control} name="department" render={({ field }) => (
          <Select id="department" label={strings.department} value={field.value} onChange={field.onChange} options={departments.map((d) => ({ value: String(d.id), label: d.name }))} invalid={Boolean(errors.department)} />
        )} />
        {errors.department && <p className="mt-1 text-xs text-danger">{errors.department.message}</p>}
      </div>
      <div>
        <label htmlFor="priority" className="mb-1 block text-xs text-fg-muted">{strings.priority}</label>
        <Controller control={control} name="priority" render={({ field }) => (
          <Select id="priority" label={strings.priority} value={field.value} onChange={field.onChange} options={[...priorityOptions]} />
        )} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="subject" className="mb-1 block text-xs text-fg-muted">{strings.subject}</label>
        <input id="subject" {...register("subject")} className={fieldClass} />
        {errors.subject && <p className="mt-1 text-xs text-danger">{errors.subject.message}</p>}
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="body" className="mb-1 block text-xs text-fg-muted">{strings.message}</label>
        <textarea id="body" rows={6} {...register("body")} className={fieldClass} />
        {errors.body && <p className="mt-1 text-xs text-danger">{errors.body.message}</p>}
      </div>
      <div>
        <label htmlFor="order_number" className="mb-1 block text-xs text-fg-muted">{strings.relatedOrder}</label>
        <input id="order_number" dir="ltr" {...register("order_number")} className={fieldClass} />
      </div>
      <div>
        <label htmlFor="attachments" className="mb-1 block text-xs text-fg-muted">{strings.attachments}</label>
        <PasteZone><input name="attachments" id="attachments" type="file" multiple accept="image/png,image/jpeg,image/webp,application/pdf" className={fieldClass} /></PasteZone>
      </div>
      <Button type="submit" disabled={formState.isSubmitting} className="sm:col-span-2">{strings.submitTicket}</Button>
    </form>
  );
}
