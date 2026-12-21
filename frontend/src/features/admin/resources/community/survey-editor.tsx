"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { JalaliDateTimePicker } from "@/components/ui/jalali-datetime-picker";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { adminAction, adminGet } from "@/features/admin/lib/api";
import { SurveyQuestionEditor } from "@/features/admin/resources/community/survey-question-editor";
import { emptyQuestion, emptySurvey, surveyFormSchema, surveyToForm, surveyToPayload, type SurveyFormValues } from "@/features/admin/resources/community/survey-form-model";
import { fieldClass } from "@/features/community/lib/field-class";

const check = "flex min-h-11 items-center gap-2 text-sm";

function KindWatcher({ index, control, ...rest }: Omit<React.ComponentProps<typeof SurveyQuestionEditor>, "kind">) {
  const kind = useWatch({ control, name: `questions.${index}.kind` });
  return <SurveyQuestionEditor index={index} control={control} kind={kind} {...rest} />;
}

/** Survey builder: settings plus ordered questions and options, saved together. */
export function SurveyEditor({ id }: { id?: string }) {
  const router = useRouter();
  const [loaded, setLoaded] = useState(!id);
  const form = useForm<SurveyFormValues>({ resolver: zodResolver(surveyFormSchema), defaultValues: emptySurvey() });
  const { register, control, handleSubmit, reset, formState } = form;
  const questions = useFieldArray({ control, name: "questions" });

  useEffect(() => {
    if (!id) return;
    let active = true;
    void adminGet(`community/surveys/${id}/`).then((result) => {
      if (!active || !result.ok) return;
      reset(surveyToForm(result.data));
      setLoaded(true);
    });
    return () => { active = false; };
  }, [id, reset]);

  const onSubmit = handleSubmit(async (values) => {
    const result = await adminAction(id ? "PUT" : "POST", id ? `community/surveys/${id}/` : "community/surveys/", surveyToPayload(values));
    if (result.ok) router.replace("/admin/surveys");
  });

  if (!loaded) return <p className="text-sm text-fg-muted">در حال بارگذاری...</p>;
  const { errors } = formState;
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <PageHeader title={id ? "ویرایش نظرسنجی" : "نظرسنجی جدید"} actions={<Button type="submit" disabled={formState.isSubmitting}>ذخیره</Button>} />
      <div className="grid grid-cols-1 gap-4 rounded-card border border-border bg-surface-raised p-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs text-fg-muted">عنوان<input {...register("title")} className={fieldClass} />{errors.title && <span role="alert" className="text-danger">{errors.title.message}</span>}</label>
        <label className="flex flex-col gap-1 text-xs text-fg-muted">نامک (slug)<input dir="ltr" {...register("slug")} className={fieldClass} />{errors.slug && <span role="alert" className="text-danger">{errors.slug.message}</span>}</label>
        <label className="flex flex-col gap-1 text-xs text-fg-muted sm:col-span-2">توضیحات<textarea rows={2} {...register("description")} className={fieldClass} /></label>
        <label className="flex flex-col gap-1 text-xs text-fg-muted sm:col-span-2">پیام تشکر پس از ثبت (اختیاری)<input {...register("thank_you_message")} className={fieldClass} /></label>
        <div className="flex flex-col gap-1 text-xs text-fg-muted">شروع<Controller control={control} name="starts_at" render={({ field }) => <JalaliDateTimePicker value={field.value} onChange={field.onChange} />} /></div>
        <div className="flex flex-col gap-1 text-xs text-fg-muted">پایان<Controller control={control} name="ends_at" render={({ field }) => <JalaliDateTimePicker value={field.value} onChange={field.onChange} />} />{errors.ends_at && <span role="alert" className="text-danger">{errors.ends_at.message}</span>}</div>
        <label className={check}><input type="checkbox" {...register("is_active")} className="size-4 accent-primary" />منتشر شود (فعال)</label>
        <label className={check}><input type="checkbox" {...register("show_results")} className="size-4 accent-primary" />نمایش نتایج به شرکت‌کنندگان</label>
        <label className={check}><input type="checkbox" {...register("is_featured")} className="size-4 accent-primary" />نمایش در صفحه‌ی اصلی</label>
      </div>
      <h2 className="font-black">سؤال‌ها</h2>
      {questions.fields.map((question, index) => (
        <KindWatcher key={question.id} index={index} control={control} register={register} errors={errors} onRemove={() => questions.remove(index)} />
      ))}
      {errors.questions?.root?.message && <p role="alert" className="text-xs text-danger">{errors.questions.root.message}</p>}
      {errors.questions?.message && <p role="alert" className="text-xs text-danger">{errors.questions.message}</p>}
      <Button variant="soft" onClick={() => questions.append(emptyQuestion())} className="self-start"><Plus className="size-4" aria-hidden />افزودن سؤال</Button>
    </form>
  );
}
