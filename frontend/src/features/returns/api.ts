import "server-only";

import { returnPolicySchema } from "@/features/returns/schemas";
import { apiGet } from "@/lib/api/server";

/** Public return rules and reasons (cached; the admin panel revalidates the `returns` tag on save). */
export const getReturnPolicy = () => apiGet("/returns/policy/", returnPolicySchema, { tags: ["returns"] });

