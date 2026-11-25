"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Paperclip } from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { attachedFiles } from "@/lib/form-files";
import { notify, requestJson } from "@/lib/api/client";
import { strings } from "@/lib/strings";
import { replySchema, ticketDetailSchema, type ReplyValues } from "@/features/tickets/schemas";

/** Customer reply form with optional attachments. */
export function ReplyForm({ number }: { number: string }) {
  const router = useRouter();
  const { register, handleSubmit, reset, formState } = useForm<ReplyValues>({
    resolver: zodResolver(replySchema),
    defaultValues: { body: "" },
  });
  const onSubmit = handleSubmit(async ({ body }, event) => {
    const form = new FormData();
    form.set("body", body);
    for (const file of attachedFiles(event)) form.append("attachments", file);
    const result = await requestJson({ method: "POST", path: `/support/tickets/${number}/reply/`, body: form, schema: ticketDetailSchema });
    notify(result);
    if (result.ok) {
      reset();
      if (event?.target instanceof HTMLFormElement) event.target.reset();
      router.refresh();
    }
  });
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-2">
      <textarea
        {...register("body")}
        rows={3}
        aria-label={strings.message}
        placeholder={strings.message}
        className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none transition-smooth focus:border-primary"
      />
      {formState.errors.body && <p className="text-xs text-danger">{formState.errors.body.message}</p>}
      <div className="flex items-center justify-between gap-2">
        <label className="flex cursor-pointer items-center gap-1 text-sm text-fg-muted">
          <Paperclip className="size-4" />
          {strings.attachments}
          <input name="attachments" type="file" multiple accept="image/png,image/jpeg,image/webp,application/pdf" className="sr-only" />
        </label>
        <Button type="submit" disabled={formState.isSubmitting}>{strings.send}</Button>
      </div>
    </form>
  );
}
