import { z } from "zod";

import type { AnswersFormValues, AnswerValue, SurveyQuestion } from "@/features/surveys/schemas";

const REQUIRED_MESSAGE = "پاسخ به این سؤال الزامی است.";
const MAX_TEXT = 1000;

/** True when the answer holds something for the question's kind. */
export function isAnswered(question: SurveyQuestion, answer: AnswerValue): boolean {
  if (question.kind === "single" || question.kind === "multiple") return answer.options.length > 0;
  if (question.kind === "rating") return answer.rating !== null;
  return answer.text.trim().length > 0;
}

export const emptyAnswers = (questions: SurveyQuestion[]): AnswersFormValues => ({
  answers: questions.map((question) => ({ question: question.id, options: [], rating: null, text: "" })),
});

/** Zod schema for one survey's answer sheet: shape plus "required questions must be answered" per question. */
export function answersSchema(questions: SurveyQuestion[]) {
  return z
    .object({
      answers: z.array(
        z.object({
          question: z.number(),
          options: z.array(z.number()),
          rating: z.number().int().min(1).max(5).nullable(),
          text: z.string().max(MAX_TEXT),
        }),
      ),
    })
    .superRefine((value, context) => {
      questions.forEach((question, index) => {
        const answer = value.answers[index];
        if (question.is_required && answer && !isAnswered(question, answer)) {
          context.addIssue({ code: "custom", path: ["answers", index], message: REQUIRED_MESSAGE });
        }
      });
    });
}

interface PayloadAnswer {
  question: number;
  options?: number[];
  rating?: number;
  text?: string;
}

/** Payload for the backend: only fields that matter for each question's kind. */
export function toPayload(questions: SurveyQuestion[], values: AnswersFormValues): { answers: PayloadAnswer[] } {
  const answers: PayloadAnswer[] = [];
  values.answers.forEach((answer, index) => {
    const question = questions[index];
    if (!question || !isAnswered(question, answer)) return;
    if (question.kind === "single" || question.kind === "multiple") answers.push({ question: answer.question, options: answer.options });
    else if (question.kind === "rating" && answer.rating !== null) answers.push({ question: answer.question, rating: answer.rating });
    else if (question.kind === "text") answers.push({ question: answer.question, text: answer.text.trim() });
  });
  return { answers };
}
