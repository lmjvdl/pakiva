import { z } from "zod";

import type { Row } from "@/features/admin/lib/api";
import { toLocalInput } from "@/features/admin/lib/fields";
import { bool, num, rows, str } from "@/features/admin/lib/row";

export const surveyKinds = [
  { value: "single", label: "تک‌انتخابی" },
  { value: "multiple", label: "چندانتخابی" },
  { value: "rating", label: "امتیاز (۱ تا ۵)" },
  { value: "text", label: "پاسخ متنی" },
] as const;

const optionSchema = z.object({ id: z.number().optional(), text: z.string().trim().min(1, "متن گزینه را وارد کنید.").max(150) });
const questionSchema = z
  .object({
    id: z.number().optional(),
    text: z.string().trim().min(1, "متن سؤال را وارد کنید.").max(300),
    kind: z.enum(["single", "multiple", "rating", "text"]),
    is_required: z.boolean(),
    options: z.array(optionSchema),
  })
  .refine((q) => !["single", "multiple"].includes(q.kind) || q.options.length >= 2, { message: "سؤال چندگزینه‌ای دست‌کم دو گزینه می‌خواهد.", path: ["options"] });

export const surveyFormSchema = z.object({
  title: z.string().trim().min(3, "عنوان را وارد کنید.").max(150),
  slug: z.string().trim().min(1, "نامک را وارد کنید.").max(170),
  description: z.string().trim().max(1000),
  thank_you_message: z.string().trim().max(200),
  is_active: z.boolean(),
  show_results: z.boolean(),
  is_featured: z.boolean(),
  starts_at: z.string(),
  ends_at: z.string(),
  questions: z.array(questionSchema).min(1, "دست‌کم یک سؤال لازم است."),
});
export type SurveyFormValues = z.infer<typeof surveyFormSchema>;

export const emptyQuestion = (): SurveyFormValues["questions"][number] => ({
  text: "", kind: "single", is_required: true, options: [{ text: "" }, { text: "" }],
});

export const emptySurvey = (): SurveyFormValues => ({
  title: "", slug: "", description: "", thank_you_message: "", is_active: false, show_results: true, is_featured: false,
  starts_at: "", ends_at: "", questions: [emptyQuestion()],
});

/** Form values from an admin survey detail row. */
export function surveyToForm(row: Row): SurveyFormValues {
  return {
    title: str(row, "title"), slug: str(row, "slug"), description: str(row, "description"), thank_you_message: str(row, "thank_you_message"),
    is_active: bool(row, "is_active"), show_results: bool(row, "show_results"), is_featured: bool(row, "is_featured"),
    starts_at: str(row, "starts_at") ? toLocalInput(str(row, "starts_at")) : "", ends_at: str(row, "ends_at") ? toLocalInput(str(row, "ends_at")) : "",
    questions: rows(row, "questions").map((q) => ({
      id: num(q, "id"), text: str(q, "text"), kind: surveyFormSchema.shape.questions.element.shape.kind.catch("single").parse(str(q, "kind")),
      is_required: bool(q, "is_required"),
      options: rows(q, "options").map((o) => ({ id: num(o, "id"), text: str(o, "text") })),
    })),
  };
}

/** API payload: dates to ISO, options dropped from question kinds that have none. */
export function surveyToPayload(values: SurveyFormValues) {
  return {
    ...values,
    starts_at: values.starts_at ? new Date(values.starts_at).toISOString() : null,
    ends_at: values.ends_at ? new Date(values.ends_at).toISOString() : null,
    questions: values.questions.map((q) => ({ ...q, options: q.kind === "single" || q.kind === "multiple" ? q.options : [] })),
  };
}
