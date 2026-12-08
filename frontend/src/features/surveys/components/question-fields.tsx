"use client";

import { Check } from "lucide-react";

import { StarInput } from "@/components/ui/star-input";
import { fieldClass } from "@/features/community/lib/field-class";
import { cn } from "@/lib/cn";
import { strings } from "@/lib/strings";
import type { AnswerValue, SurveyQuestion } from "@/features/surveys/schemas";

interface FieldProps {
  question: SurveyQuestion;
  value: AnswerValue;
  onChange: (value: AnswerValue) => void;
}

function ChoiceField({ question, value, onChange }: FieldProps) {
  const multiple = question.kind === "multiple";
  const toggle = (id: number) => {
    const selected = value.options.includes(id);
    onChange({ ...value, options: multiple ? (selected ? value.options.filter((o) => o !== id) : [...value.options, id]) : [id] });
  };
  return (
    <div role={multiple ? "group" : "radiogroup"} aria-label={question.text} className="grid gap-2 sm:grid-cols-2">
      {question.options.map((option) => {
        const selected = value.options.includes(option.id);
        return (
          <button
            key={option.id} type="button" role={multiple ? "checkbox" : "radio"} aria-checked={selected} onClick={() => toggle(option.id)}
            className={cn("transition-smooth flex min-h-12 items-center gap-3 rounded-xl border px-3 text-start text-sm", selected ? "border-primary bg-primary-soft" : "border-border hover:border-primary/60")}
          >
            <span aria-hidden className={cn("flex size-5 shrink-0 items-center justify-center border", multiple ? "rounded-md" : "rounded-full", selected ? "border-primary bg-primary text-primary-fg" : "border-border")}>
              {selected && <Check className="size-3.5" />}
            </span>
            {option.text}
          </button>
        );
      })}
    </div>
  );
}

/** Input matching a survey question's kind. */
export function QuestionField(props: FieldProps) {
  const { question, value, onChange } = props;
  if (question.kind === "rating") return <StarInput label={question.text} value={value.rating ?? 0} onChange={(rating) => onChange({ ...value, rating })} />;
  if (question.kind === "text") {
    return <textarea aria-label={question.text} rows={3} maxLength={1000} value={value.text} placeholder={strings.surveyYourAnswerText} onChange={(e) => onChange({ ...value, text: e.target.value })} className={fieldClass} />;
  }
  return <ChoiceField {...props} />;
}
