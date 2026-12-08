import { describe, expect, it } from "vitest";

import type { SurveyQuestion } from "@/features/surveys/schemas";
import { answersSchema, emptyAnswers, isAnswered, toPayload } from "./answers";

const questions: SurveyQuestion[] = [
  { id: 1, text: "q1", kind: "single", is_required: true, options: [{ id: 10, text: "a" }, { id: 11, text: "b" }] },
  { id: 2, text: "q2", kind: "multiple", is_required: false, options: [{ id: 20, text: "c" }, { id: 21, text: "d" }] },
  { id: 3, text: "q3", kind: "rating", is_required: true, options: [] },
  { id: 4, text: "q4", kind: "text", is_required: false, options: [] },
];

describe("survey answers", () => {
  it("creates one empty slot per question, in order", () => {
    expect(emptyAnswers(questions).answers.map((a) => a.question)).toEqual([1, 2, 3, 4]);
  });
  it("detects answered state by kind", () => {
    const blank = emptyAnswers(questions).answers;
    expect(questions.map((q, i) => isAnswered(q, blank[i]!))).toEqual([false, false, false, false]);
    expect(isAnswered(questions[0]!, { ...blank[0]!, options: [10] })).toBe(true);
    expect(isAnswered(questions[2]!, { ...blank[2]!, rating: 3 })).toBe(true);
    expect(isAnswered(questions[3]!, { ...blank[3]!, text: "  " })).toBe(false);
  });
  it("requires only the required questions", () => {
    const schema = answersSchema(questions);
    const result = schema.safeParse(emptyAnswers(questions));
    expect(result.success).toBe(false);
    expect(!result.success && result.error.issues.map((issue) => issue.path[1])).toEqual([0, 2]);
    const filled = emptyAnswers(questions);
    filled.answers[0]!.options = [10];
    filled.answers[2]!.rating = 4;
    expect(schema.safeParse(filled).success).toBe(true);
  });
  it("builds a payload with only answered questions and the right field per kind", () => {
    const values = emptyAnswers(questions);
    values.answers[0]!.options = [10];
    values.answers[2]!.rating = 5;
    values.answers[3]!.text = " عالی ";
    expect(toPayload(questions, values)).toEqual({
      answers: [{ question: 1, options: [10] }, { question: 3, rating: 5 }, { question: 4, text: "عالی" }],
    });
  });
});
