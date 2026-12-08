"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { StarInput } from "@/components/ui/star-input";
import { CharCount } from "@/features/community/components/char-count";
import { ChipGroup } from "@/features/community/components/chip-group";
import { FormField } from "@/features/community/components/form-field";
import { fieldClass } from "@/features/community/lib/field-class";
import { notify, requestJson } from "@/lib/api/client";
import { strings } from "@/lib/strings";
import {
  feedbackCreatedSchema, feedbackFormSchema, feedbackKinds, feedbackTopics, MAX_MESSAGE_LENGTH,
  type FeedbackFormInput, type FeedbackFormValues,
} from "@/features/feedback/schemas";

const defaults: FeedbackFormInput = {
  kind: "suggestion", topic: "website", message: "", satisfaction: null, name: "", mobile: "", email: "", website: "",
};

interface FeedbackFormProps {
  onSent: () => void;
}

/** Criticism / suggestion form open to guests and customers (RHF + zod, honeypot field). */
export function FeedbackForm({ onSent }: FeedbackFormProps) {
  const [code, setCode] = useState<string | null>(null);
  const { register, control, handleSubmit, reset, formState } = useForm<FeedbackFormInput, unknown, FeedbackFormValues>({
    resolver: zodResolver(feedbackFormSchema), defaultValues: defaults,
  });
  const { errors } = formState;

  const onSubmit = handleSubmit(async (values) => {
    const result = await requestJson({ method: "POST", path: "/feedback/", body: values, schema: feedbackCreatedSchema });
    notify(result);
    if (!result.ok) return;
    setCode(result.data?.code ?? "");
    reset(defaults);
    onSent();
  });

  if (code !== null) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-card border border-border bg-surface-raised p-8 text-center">
        <CheckCircle2 className="size-12 text-success" aria-hidden />
        <h2 className="text-lg font-black">{strings.feedbackDone}</h2>
        {code && <p className="text-sm text-fg-muted">{strings.feedbackCode}: <b dir="ltr" className="text-fg">{code}</b></p>}
        <Button variant="soft" onClick={() => setCode(null)}>{strings.feedbackSendAnother}</Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4 rounded-card border border-border bg-surface-raised p-4 sm:grid-cols-2 sm:p-6">
      <div className="sm:col-span-2">
        <p className="mb-1 text-xs text-fg-muted">{strings.feedbackKind}</p>
        <Controller control={control} name="kind" render={({ field }) => <ChipGroup label={strings.feedbackKind} value={field.value} options={feedbackKinds} onChange={field.onChange} />} />
      </div>
      <FormField id="feedback-topic" label={strings.feedbackTopic}>
        <Controller control={control} name="topic" render={({ field }) => <Select id="feedback-topic" label={strings.feedbackTopic} value={field.value} onChange={field.onChange} options={[...feedbackTopics]} />} />
      </FormField>
      <FormField id="feedback-satisfaction" label={strings.feedbackSatisfaction}>
        <Controller control={control} name="satisfaction" render={({ field }) => <StarInput label={strings.feedbackSatisfaction} value={field.value ?? 0} onChange={field.onChange} />} />
      </FormField>
      <div className="sm:col-span-2">
        <FormField id="feedback-message" label={strings.feedbackMessage} error={errors.message?.message}>
          <textarea id="feedback-message" rows={6} maxLength={MAX_MESSAGE_LENGTH} placeholder={strings.feedbackMessagePlaceholder} {...register("message")} className={fieldClass} />
        </FormField>
        <p className="mt-1 text-end"><CharCount control={control} name="message" max={MAX_MESSAGE_LENGTH} /></p>
      </div>
      <p className="text-xs text-fg-muted sm:col-span-2">{strings.feedbackContactHint}</p>
      <FormField id="feedback-name" label={strings.feedbackName} error={errors.name?.message}>
        <input id="feedback-name" autoComplete="name" {...register("name")} className={fieldClass} />
      </FormField>
      <FormField id="feedback-mobile" label={strings.feedbackMobile} error={errors.mobile?.message}>
        <input id="feedback-mobile" dir="ltr" inputMode="tel" autoComplete="tel" {...register("mobile")} className={fieldClass} />
      </FormField>
      <div className="sm:col-span-2">
        <FormField id="feedback-email" label={strings.feedbackEmail} error={errors.email?.message}>
          <input id="feedback-email" dir="ltr" type="email" autoComplete="email" {...register("email")} className={fieldClass} />
        </FormField>
      </div>
      <input {...register("website")} tabIndex={-1} autoComplete="off" aria-hidden className="absolute -start-[9999px] size-0 opacity-0" />
      <Button type="submit" disabled={formState.isSubmitting} className="sm:col-span-2">{strings.feedbackSubmit}</Button>
    </form>
  );
}
