"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { StarInput } from "@/components/ui/star-input";
import { FormField } from "@/features/community/components/form-field";
import { fieldClass } from "@/features/community/lib/field-class";
import { notify, requestJson } from "@/lib/api/client";
import { cn } from "@/lib/cn";
import { strings } from "@/lib/strings";
import { PointsInput } from "@/features/reviews/components/points-input";
import { ownReviewSchema, reviewFormSchema, type OwnReview, type ReviewFormValues } from "@/features/reviews/schemas";

interface ReviewFormProps {
  slug: string;
  /** Present when editing the author's existing review. */
  existing?: OwnReview;
  onDone: () => void;
  onCancel: () => void;
}

const recommendOptions = [
  { value: true, label: strings.recommendYes },
  { value: false, label: strings.recommendNo },
] as const;

/** Create or edit a review (RHF + zod). The backend decides the toast text and the moderation outcome. */
export function ReviewForm({ slug, existing, onDone, onCancel }: ReviewFormProps) {
  const { register, control, handleSubmit, formState } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewFormSchema),
    defaultValues: {
      rating: existing?.rating ?? 0, title: existing?.title ?? "", body: existing?.body ?? "",
      pros: existing?.pros ?? [], cons: existing?.cons ?? [], recommend: existing?.recommend ?? null,
    },
  });
  const { errors } = formState;

  const onSubmit = handleSubmit(async (values) => {
    const result = await requestJson({
      method: existing ? "PATCH" : "POST",
      path: existing ? `/reviews/${existing.id}/` : `/reviews/products/${encodeURIComponent(slug)}/`,
      body: values,
      schema: ownReviewSchema,
    });
    notify(result);
    if (result.ok) onDone();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 rounded-card border border-border bg-surface-raised p-4 sm:p-5">
      <h3 className="font-bold">{existing ? strings.editReview : strings.writeReview}</h3>
      <FormField id="review-rating" label={strings.yourRating} error={errors.rating?.message}>
        <Controller control={control} name="rating" render={({ field }) => (
          <StarInput label={strings.yourRating} value={field.value} onChange={field.onChange} invalid={Boolean(errors.rating)} />
        )} />
      </FormField>
      <FormField id="review-title" label={strings.reviewTitleLabel} error={errors.title?.message}>
        <input id="review-title" maxLength={100} {...register("title")} className={fieldClass} />
      </FormField>
      <FormField id="review-body" label={strings.reviewBodyLabel} hint={strings.reviewBodyHint} error={errors.body?.message}>
        <textarea id="review-body" rows={5} maxLength={2000} {...register("body")} className={fieldClass} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <Controller control={control} name="pros" render={({ field }) => <PointsInput id="review-pros" label={strings.prosLabel} value={field.value} onChange={field.onChange} />} />
        <Controller control={control} name="cons" render={({ field }) => <PointsInput id="review-cons" label={strings.consLabel} value={field.value} onChange={field.onChange} />} />
      </div>
      <Controller control={control} name="recommend" render={({ field }) => (
        <fieldset>
          <legend className="mb-1 text-xs text-fg-muted">{strings.recommendLabel}</legend>
          <div className="flex flex-wrap gap-2">
            {recommendOptions.map((option) => (
              <button
                key={String(option.value)} type="button" aria-pressed={field.value === option.value}
                onClick={() => field.onChange(field.value === option.value ? null : option.value)}
                className={cn("transition-smooth min-h-10 rounded-full px-4 text-sm", field.value === option.value ? "bg-primary text-primary-fg" : "bg-surface-sunken text-fg-muted hover:text-fg")}
              >
                {option.label}
              </button>
            ))}
          </div>
        </fieldset>
      )} />
      <div className="flex gap-2">
        <Button type="submit" disabled={formState.isSubmitting}>{strings.submit}</Button>
        <Button variant="ghost" onClick={onCancel}>{strings.cancel}</Button>
      </div>
    </form>
  );
}
