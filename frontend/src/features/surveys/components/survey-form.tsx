"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { notify, requestJson } from "@/lib/api/client";
import { strings } from "@/lib/strings";
import { QuestionField } from "@/features/surveys/components/question-fields";
import { answersSchema, emptyAnswers, toPayload } from "@/features/surveys/lib/answers";
import { submitResultSchema, type AnswersFormValues, type SurveyDetail, type SurveyResults } from "@/features/surveys/schemas";

interface SurveyFormProps {
  survey: SurveyDetail;
  /** Called after a successful submit with the results the backend chose to reveal (if any). */
  onSubmitted: (results: SurveyResults | null) => void;
}

/** Answer sheet for one survey (RHF + a schema built from its questions). */
export function SurveyForm({ survey, onSubmitted }: SurveyFormProps) {
  const schema = useMemo(() => answersSchema(survey.questions), [survey.questions]);
  const { control, handleSubmit, formState } = useForm<AnswersFormValues>({
    resolver: zodResolver(schema), defaultValues: emptyAnswers(survey.questions),
  });

  const onSubmit = handleSubmit(async (values) => {
    const result = await requestJson({
      method: "POST", path: `/surveys/${encodeURIComponent(survey.slug)}/submit/`, body: toPayload(survey.questions, values), schema: submitResultSchema,
    });
    notify(result);
    if (result.ok) onSubmitted(result.data.results);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      {survey.questions.map((question, index) => {
        const error = formState.errors.answers?.[index]?.message;
        return (
          <fieldset key={question.id} className="flex flex-col gap-3">
            <legend className="mb-1 text-sm font-bold leading-7">
              {question.text}
              {question.is_required && <span className="ms-2 text-xs font-normal text-danger">{strings.surveyRequired}</span>}
            </legend>
            <Controller control={control} name={`answers.${index}`} render={({ field }) => <QuestionField question={question} value={field.value} onChange={field.onChange} />} />
            {error && <p role="alert" className="text-xs text-danger">{error}</p>}
          </fieldset>
        );
      })}
      <Button type="submit" disabled={formState.isSubmitting} className="self-start">{strings.surveySubmit}</Button>
    </form>
  );
}
