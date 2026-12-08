"use client";

import { Plus, Trash2 } from "lucide-react";
import { Controller, useFieldArray, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";

import { Select } from "@/components/ui/select";
import { surveyKinds, type SurveyFormValues } from "@/features/admin/resources/community/survey-form-model";
import { fieldClass } from "@/features/community/lib/field-class";

interface Props {
  index: number;
  control: Control<SurveyFormValues>;
  register: UseFormRegister<SurveyFormValues>;
  errors: FieldErrors<SurveyFormValues>;
  onRemove: () => void;
  kind: string;
}

/** One question of the survey builder, with its options when the kind is a choice. */
export function SurveyQuestionEditor({ index, control, register, errors, onRemove, kind }: Props) {
  const options = useFieldArray({ control, name: `questions.${index}.options` });
  const error = errors.questions?.[index];
  const choice = kind === "single" || kind === "multiple";
  return (
    <fieldset className="flex flex-col gap-3 rounded-card border border-border bg-surface-raised p-4">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-60 flex-1">
          <input aria-label={`متن سؤال ${index + 1}`} placeholder={`سؤال ${index + 1}`} {...register(`questions.${index}.text`)} className={fieldClass} />
          {error?.text && <p role="alert" className="mt-1 text-xs text-danger">{error.text.message}</p>}
        </div>
        <Controller control={control} name={`questions.${index}.kind`} render={({ field }) => (
          <Select label="نوع سؤال" value={field.value} onChange={field.onChange} options={[...surveyKinds]} className="min-w-40" />
        )} />
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" {...register(`questions.${index}.is_required`)} className="size-4 accent-primary" />الزامی</label>
        <button type="button" onClick={onRemove} aria-label="حذف سؤال" className="flex size-11 items-center justify-center rounded-xl text-danger hover:bg-danger/10"><Trash2 className="size-5" /></button>
      </div>
      {choice && (
        <div className="flex flex-col gap-2 ps-4">
          {options.fields.map((option, optionIndex) => (
            <div key={option.id} className="flex items-center gap-2">
              <input aria-label={`گزینه ${optionIndex + 1}`} placeholder={`گزینه ${optionIndex + 1}`} {...register(`questions.${index}.options.${optionIndex}.text`)} className={fieldClass} />
              <button type="button" onClick={() => options.remove(optionIndex)} aria-label="حذف گزینه" className="flex size-10 shrink-0 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-sunken"><Trash2 className="size-4" /></button>
            </div>
          ))}
          {error?.options?.message && <p role="alert" className="text-xs text-danger">{error.options.message}</p>}
          <button type="button" onClick={() => options.append({ text: "" })} className="flex min-h-9 w-fit items-center gap-1 rounded-lg px-2 text-xs text-primary-ink hover:bg-primary-soft"><Plus className="size-4" />افزودن گزینه</button>
        </div>
      )}
    </fieldset>
  );
}
