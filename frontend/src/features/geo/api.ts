import { z } from "zod";

import { requestJson } from "@/lib/api/client";
import type { ApiResult } from "@/lib/api/envelope";
import { publicEnv } from "@/lib/env/public";

export const provinceSchema = z.object({ id: z.number(), code: z.number(), name: z.string(), slug: z.string() });
export const citySchema = provinceSchema;
export type Province = z.infer<typeof provinceSchema>;
export type City = z.infer<typeof citySchema>;

const base = publicEnv.NEXT_PUBLIC_API_URL;

export const fetchProvinces = (): Promise<ApiResult<Province[]>> =>
  requestJson({ method: "GET", path: "/geo/provinces/", schema: z.array(provinceSchema), base });

export const fetchCities = (provinceId: string): Promise<ApiResult<City[]>> =>
  requestJson({ method: "GET", path: `/geo/provinces/${provinceId}/cities/`, schema: z.array(citySchema), base });
