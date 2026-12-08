import { z } from "zod";

export const questionKindSchema = z.enum(["single", "multiple", "rating", "text"]);
export type QuestionKind = z.infer<typeof questionKindSchema>;

export const surveyOptionSchema = z.object({ id: z.number(), text: z.string() });

export const surveyQuestionSchema = z.object({
  id: z.number(),
  text: z.string(),
  kind: questionKindSchema,
  is_required: z.boolean(),
  options: z.array(surveyOptionSchema),
});
export type SurveyQuestion = z.infer<typeof surveyQuestionSchema>;

export const surveyListItemSchema = z.object({
  id: z.number(),
  title: z.string(),
  slug: z.string(),
  description: z.string(),
  starts_at: z.string().nullable(),
  ends_at: z.string().nullable(),
  show_results: z.boolean(),
  state: z.enum(["open", "ended"]),
  responses_total: z.number(),
});
export type SurveyListItem = z.infer<typeof surveyListItemSchema>;

export const surveyDetailSchema = surveyListItemSchema.extend({ questions: z.array(surveyQuestionSchema) });
export type SurveyDetail = z.infer<typeof surveyDetailSchema>;

const resultBase = { id: z.number(), text: z.string(), respondents: z.number() };
const choiceResultSchema = z.object({
  ...resultBase,
  kind: z.enum(["single", "multiple"]),
  options: z.array(z.object({ id: z.number(), text: z.string(), count: z.number(), percent: z.number() })),
});
const ratingResultSchema = z.object({
  ...resultBase,
  kind: z.literal("rating"),
  average: z.number(),
  distribution: z.record(z.string(), z.number()),
});
const textResultSchema = z.object({ ...resultBase, kind: z.literal("text") });

export const surveyResultsSchema = z.object({
  responses_total: z.number(),
  questions: z.array(z.union([choiceResultSchema, ratingResultSchema, textResultSchema])),
});
export type SurveyResults = z.infer<typeof surveyResultsSchema>;
export type QuestionResult = SurveyResults["questions"][number];

export const submitResultSchema = z.object({ results: surveyResultsSchema.nullable() });
export const respondedSchema = z.object({ responded: z.boolean() });

export interface AnswerValue {
  question: number;
  options: number[];
  rating: number | null;
  text: string;
}
export interface AnswersFormValues {
  answers: AnswerValue[];
}
