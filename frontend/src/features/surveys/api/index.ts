import "server-only";
import { z } from "zod";

import { apiGet } from "@/lib/api/server";
import { surveyDetailSchema, surveyListItemSchema } from "@/features/surveys/schemas";

export const getSurveys = () => apiGet("/surveys/", z.array(surveyListItemSchema), { tags: ["surveys"] });

export const getSurvey = (slug: string) => apiGet(`/surveys/${encodeURIComponent(slug)}/`, surveyDetailSchema, { tags: ["surveys"] });

export const getFeaturedSurvey = () => apiGet("/surveys/featured/", surveyDetailSchema.nullable(), { tags: ["surveys"] });
